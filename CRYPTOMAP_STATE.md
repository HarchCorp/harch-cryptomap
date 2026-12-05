# CRYPTOMAP_STATE

## Status

Healthy and green — **44/44 tests**, lint/typecheck/build clean, viewport policy machine-checked at 390px (3/3 routes, 0px overflow); dataset pins engine **v0.2.3** (chantier 53 coordinated release); provenance machine-enforced in CI on both sides. **2026-12-06 (chantier 53): the TS side caught up with the engine — seven KB entries the port was missing (md5, dsa/ssh-dss, x25519/x448/ed448, md5withrsaencryption) + case-insensitive KB fallback mirror; the parser accepts the engine's new `public-key` and `ssh-host-key` kinds (they would have been silently dropped); dataset refreshed from the released tag. Deployment target `app.harchsecurity.tech`: the Vercel project does NOT exist yet (founder-gated; the builder verified the build exits 0 from this repo).** Last updated 2026-12-06.

## What the project is

Harch CryptoMap (HarchCorp/harch-cryptomap) — the Cryptographic Intelligence **product
application**: a Next.js 16 pure front-end + one read-only dataset API over the
engine-generated laboratory dataset (`data/lab/*`). It embeds a TypeScript port of the
Python risk engine (`src/lib/risk.ts`, parity-tested against `data/lab/report.json`),
renders the migration queue, the system-level dependency graph (frozen contract
`harch-crypto-dependency-graph/1.0`) and a live context tuner. Deployment target:
`app.harchsecurity.tech` (Vercel). Bun-managed, vitest-tested, CI on GitHub Actions.

## Architecture map

| Path | Role |
|---|---|
| `src/app/page.tsx`, `demo/page.tsx`, `methodology/page.tsx` | landing / lab dashboard / methodology pages (App Router, all static) |
| `src/app/api/lab/[file]/route.ts` | read-only dataset API, 6-file allow-list |
| `src/lib/risk.ts` | TS port of the engine (`harch_crypto/risk.py`): KB, weights W, `classify`/`score`/`prioritize`/`summarize` |
| `src/lib/graph.ts` | frozen-contract parser + pure views (`parseGraph`, `graphKpis`, `chainsBySystem`, `chainsByFamily`, `edgesByType`) |
| `src/lib/data.ts` | typed dataset loading, `byFamily`/`byKind`, `renderMarkdown` |
| `src/components/dashboard/*` | KPI band, charts, priority table, dependency graph (hand-rolled layered SVG), context tuner, register table, exports |
| `src/tests/*.test.ts` | parity (3), graph parser/views (16), scoring vectors (16) |
| `data/lab/*` | engine v0.2.1 dataset: inventory (16 assets), report (reference), cbom, register, graph, report.md, PROVENANCE.md |
| `scripts/refresh_demo.sh`, `scripts/gen_provisional_graph.py` | engine → dataset refresh; offline graph fallback |
| `.github/workflows/ci.yml` | bun: install → lint → typecheck → test → build; plus `dataset-sync` (re-export from the pinned engine tag + `lab/check_sync.py`) |

## What works

- `bun run test` → 41/41 (39 + 2 crv-only-JWK vectors).
- `bun run lint`, `bun run typecheck`, `bun run build` all exit 0 (build output: 5 routes,
  `/demo` statically prerendered).
- `bun run test:viewport` → 3/3 routes PASS at 390px (0px overflow), detector negative-tested.
- TS/Python parity: every score, rank, deadline and reason list of `report.json`
  reproduced item by item; exposure summary + determinism asserted.
- **Dataset sync (chantier 46)**: `python3 lab/check_sync.py` from engine v0.2.1
  tag-clone reproduces `data/lab/` exactly modulo declared noise — verified
  locally exactly as the CI job runs it.
- Graph contract parsing: strict structure, lenient content, now loss-free on the
  committed dataset (34/34 nodes, 33/33 edges after the alias fix).
- Exports (JSON/Markdown/CBOM/graph) of the current, possibly re-tuned state; client-side only.

## What is broken or incomplete

- Nothing broken at HEAD. Open items are ranked under "Findings not yet fixed".

## Work completed this session — chantier 49 (2026-12-05, engine v0.2.2)

1. **Cr-only JWK classification mirrored**: TS KB gains the eight
   curve-name entries (engine v0.2.2) — `p-256`/`secp256r1`/… classify onto
   the ec family instead of "unknown" (score 0). +2 vectors (all eight
   names; the no-key_size scoring path).
2. **Dataset refreshed from engine v0.2.2** — `engine` field pins
   `harch-crypto-engine/0.2.2`; diff is the engine string + declared
   per-run noise only (zero drift: no crv-only JWK in the demo fixtures);
   check_sync exit 0, parity 41/41.

## Work completed this session — chantier 48 (2026-12-05, roadmap rank 8)

1. **390 px viewport policy machine-enforced** (`scripts/viewport_check.mjs` +
   `test:viewport` script + CI `viewport` job with cached Playwright
   chromium): `/`, `/demo` and `/methodology` load at 390×844 against the
   production build; any page-level horizontal overflow fails the build.
   Verified locally: all 3 routes PASS (0px), and the detector was
   negative-tested (an injected 600px element is caught: overflow 210px).
2. **ChainDetail edge collision fixed**: edges are now grouped per node
   pair and every edge of the pair is rendered (identity `from>to>type`,
   order by type) — when the engine emits multiple edge types between the
   same pair, no evidence is silently dropped.

## Work completed this session (2026-12-05, chantier 46 — roadmap rank 5)

1. **Canonical tie-break mirrored** in `src/lib/risk.ts` (`prioritize`):
   equal scores order by (location, id) — mirror of `_tiebreak` in the
   engine's `risk.py` (v0.2.1). The old sort kept input order on ties, which
   is filesystem-dependent upstream; ranks 9/11 of the demo report could
   legitimately differ between the Python export and the TS port on a fresh
   dataset. +2 unit vectors (input-order independence, id fallback).
2. **Dataset refreshed from engine v0.2.1** via `scripts/refresh_demo.sh`:
   `engine` field pins `harch-crypto-engine/0.2.1`; asset arrays and tied
   ranks are now canonical. Zero score drift (parity test reproduces every
   item on the refreshed dataset).
3. **CI `dataset-sync` job**: reads the pinned version from the dataset's
   own `engine` field, clones the engine **at that tag** (public repo),
   re-exports, and requires `lab/check_sync.py` to pass against the
   committed `data/lab/` — hand-edits, partial refreshes and pins to
   unreleased engine versions now fail the build. PROVENANCE.md documents
   the enforced convention and the refresh policy (refresh from a released
   tag, not unreleased `main`).

## Work completed in the previous session

1. **Classification alignment (roadmap rank 4, coordinated with
   harch-crypto-engine)**: `src/lib/risk.ts` classify now resolves
   parameterized PQC names to their family (`ml-kem-768` → ml-kem,
   `ml-dsa-65` → ml-dsa, `slh-dsa-sha2-256s` → slh-dsa via the new
   `slh-dsa` prefix) — identical change in the engine's `risk.py`. The old
   test documenting the "ml- prefix yields unknown" behavior was replaced by
   the aligned vectors + fallback + hybrid-group tests. Verified: 37/37
   vitest (3 new expectations groups), `tsc --noEmit` clean, `eslint .`
   clean; engine side 64/64 unit + selftest 31/31 + fresh demo export
   identical to the committed `data/lab/` dataset modulo per-run noise
   (no parameterized names in the dataset → zero drift).

## Work completed in previous sessions

| SHA | Message |
|---|---|
| `36e6d55` | fix(graphe) : le parseur accepte le kind engine « source-reference » — 4 nœuds et 8 arêtes n'étaient plus perdus silencieusement |
| `dab840c` | test(risque) : vecteurs de scoring calculés à la main pour les branches non couvertes |
| `6005898` | docs(dataset) : PROVENANCE, README, méthodologie alignés sur le graphe émis par le moteur v0.2.0 |

All three pushed to `origin/main`, GPG-signed (EDDSA key 68A0…60F2, verified `Good signature`).

## Tests & verification

Commands and observed results (bun 1.x present at `/usr/local/bin/bun`):

- `bun install` → 436 packages, 3.9 s
- `bun run test` → `Test Files 3 passed (3)`, `Tests 44 passed (44)`
  (chantier 53: was 41; +2 KB-parity vector tests, +1 parser test for the
  engine v0.2.3 kinds)
- `bun run lint` (eslint .) → exit 0
- `bun run typecheck` (tsc --noEmit) → exit 0
- `bun run build` → exit 0, `/demo` prerendered
- `node scripts/viewport_check.mjs` (against `next start`) → 3/3 routes PASS
  at 390×844, 0px horizontal overflow
- Dataset refresh (chantier 53): `bash scripts/refresh_demo.sh
  ../harch-crypto-engine` → dataset pins `harch-crypto-engine/0.2.3`; vitest
  44/44 immediately after the refresh (TS/Python parity holds on the new
  dataset, including the three `public-key` assets)

## Chantier 53 — TS parity + additive contract kinds (2026-12-06)

Coordinated with the engine's v0.2.3 release (same window; the dataset pins
the released tag, so CI stays green on both sides at every step):

- **Seven KB entries the TS port was missing** (`md5` — classically broken,
  not unknown; `dsa`/`ssh-dss`; `x25519`/`x448`/`ed448`;
  `md5withrsaencryption`): an asset carrying one of them scored 0 "unknown"
  in the product while the engine scored it. Real parity defect, made
  user-visible by the engine's SSH/public-key work.
- **Case-insensitive KB fallback** (`KB_LOWER`) mirrors the engine's
  `_KB_LOWER`: `id-ecPublicKey`/`rsaEncryption` previously resolved only in
  exact case, and a bare public key carries no signature field to rescue it.
- **Parser accepts `public-key` and `ssh-host-key`** (`ASSET_KINDS` +
  column labels): unknown kinds are dropped at parse — without this, a
  refreshed dataset would have silently lost every public-key asset (the
  same data-loss class the `source-reference` alias mechanism fixed).
- **Methodology page documents the extended edge semantics** (key_match
  cert → public key → private key; serves from an SSH host key via the wire
  format); home/demo collector copy mentions published public keys.
- Contract stays `harch-crypto-dependency-graph/1.0` — additive, recorded in
  harch-crypto-docs ADR-E007.

## Findings not yet fixed (ranked)

1. ~~Composite PQC names classify as unknown~~ **DONE (2026-12-05, chantier
   46/49 coordinated)**: parameterized names + curve names resolve to their
   families on BOTH sides, parity-tested.
2. ~~0px mobile overflow policy has no automated enforcement~~ **DONE (2026-12-05, chantier 48)**: `scripts/viewport_check.mjs` + CI `viewport` job — each route loaded at 390×844 against the production build, page-level `scrollWidth > clientWidth` fails the build (internal scroll containers excluded by design; detector negative-tested with an injected 600px element).
3. ~~ChainDetail edge lookup can collide~~ **DONE (2026-12-05, chantier 48)**: edges grouped per pair and rendered ALL (identity `from>to>type`, deterministic order by type) — no evidence silently dropped when a node pair carries multiple edge types.
4. ~~KB dead key `rsaEncryption`~~ **DONE (chantier 53)**: the case-insensitive
   KB fallback resolves every casing; the dead-key remark is obsolete (the
   engine keeps its exact-case entry for the same reason).
5. **SVG tooltips are hover-only.** Node/edge `<title>`s are not keyboard-reachable; the
   chain list (real buttons, `aria-expanded`) carries the same information, so impact is low.
6. **`ssh-host-key` columns render, but no dataset ships SSH assets yet** —
   the demo dataset has no live sshd (deliberate: the lab selftest stays
   sshd-free). The kind is parser- and layout-ready (chantier 53); SSH
   evidence appears only when a real scan inventories an SSH endpoint.

## Blockers & access limitations

- No `gh` CLI and no GitHub MCP tools in this environment — open issues/PRs for
  HarchCorp/harch-cryptomap could not be inspected.
- The engine repo (harch-crypto-engine) is out of this agent's scope, so the Python side
  of finding #1 could not be checked directly.
- No browser automation available here; overflow/a11y conclusions are from static analysis
  and the prerendered HTML, not a live viewport.

## Exact next steps (ranked)

1. ~~Composite PQC names parity~~ done (2026-12-05). ~~390px CI gate~~ done
   (2026-12-05). ~~KB parity + additive kinds (engine v0.2.3)~~ done
   (2026-12-06, chantier 53).
2. Vercel deployment for `app.harchsecurity.tech` remains pending — the
   project does not exist yet (founder-gated; DNS ready; the Vercel builder
   already verified the build exits 0 from this repo during the 2026-12-06
   import check).
3. Inspect open issues/PRs on GitHub once access is available.
