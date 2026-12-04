#!/usr/bin/env node
/**
 * 390 px viewport policy check — 0 px horizontal overflow (roadmap rank 8).
 *
 * The mobile policy ("no horizontal scrolling on a 390 px viewport") was
 * verified only by design (SVG wrapped in `overflow-x-auto` + `min-w`
 * inside the graph, truncated labels, `flex-wrap` legends) and by the VLM
 * pass — never by a machine. This script makes it CI-testable: it loads
 * each route at 390×844 and asserts the document itself does not scroll
 * horizontally. Internal scroll containers (the graph's own scroller) are
 * fine — only the page-level `scrollWidth > clientWidth` fails.
 *
 * Usage (expects the production server running):
 *   BASE_URL=http://localhost:3000 bun run test:viewport
 * Env:
 *   BASE_URL  default http://localhost:3000
 *   ROUTES    comma-separated, default /,/demo,/methodology
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ROUTES = (process.env.ROUTES ?? "/,/demo,/methodology")
  .split(",")
  .map((r) => r.trim())
  .filter(Boolean);
const WIDTH = 390;
const HEIGHT = 844;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });

let failed = 0;
for (const route of ROUTES) {
  try {
    await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 30000 });
    if (route === "/demo") {
      // the dependency graph is fetched client-side; wait for its SVG
      await page.waitForSelector("svg", { timeout: 15000 }).catch(() => { });
    }
    await page.waitForTimeout(250); // fonts/layout settle
    const m = await page.evaluate(() => {
      const de = document.documentElement;
      const offenders = [];
      for (const el of [document.body, ...Array.from(document.body.children)]) {
        const r = el.getBoundingClientRect();
        const cls = el.className && el.className.toString
          ? "." + el.className.toString().trim().split(/\s+/).slice(0, 3).join(".")
          : "";
        if (r.right > de.clientWidth + 1) {
          offenders.push(
            `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${cls} right=${Math.round(r.right)}`);
        }
      }
      return {
        scrollWidth: de.scrollWidth,
        clientWidth: de.clientWidth,
        innerWidth: window.innerWidth,
        offenders,
      };
    });
    const overflow = m.scrollWidth - m.clientWidth;
    if (overflow > 0) {
      failed++;
      console.error(
        `FAIL ${route}: ${overflow}px horizontal overflow at ${WIDTH}px ` +
        `(scrollWidth ${m.scrollWidth} > clientWidth ${m.clientWidth}); ` +
        `page-level offenders: ${m.offenders.join(" | ") || "none visible at top level"}`);
    } else {
      console.log(
        `PASS ${route}: 0px horizontal overflow at ${WIDTH}px ` +
        `(scrollWidth ${m.scrollWidth} = clientWidth ${m.clientWidth})`);
    }
  } catch (e) {
    failed++;
    console.error(`FAIL ${route}: ${String(e.message ?? e).split("\n")[0]}`);
  }
}

await browser.close();
if (failed) {
  console.error(`viewport policy: ${failed} route(s) FAILED at ${WIDTH}px`);
  process.exit(1);
}
console.log(`viewport policy: all ${ROUTES.length} route(s) pass at ${WIDTH}px`);
