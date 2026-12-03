import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

/**
 * Serves the engine-generated laboratory dataset over HTTP — the same files
 * the dashboard renders. Read-only, no parameters beyond the dataset file
 * name (allow-list enforced).
 *
 *   GET /api/lab/inventory.json
 *   GET /api/lab/report.json
 *   GET /api/lab/report.md
 *   GET /api/lab/cbom.json
 *   GET /api/lab/register.json
 *   GET /api/lab/graph.json
 */
const ALLOWED = new Set([
  "inventory.json",
  "report.json",
  "report.md",
  "cbom.json",
  "register.json",
  "graph.json",
]);

const TYPES: Record<string, string> = {
  json: "application/json; charset=utf-8",
  md: "text/markdown; charset=utf-8",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  if (!ALLOWED.has(file)) {
    return NextResponse.json(
      { error: "unknown dataset file", allowed: [...ALLOWED] },
      { status: 404 }
    );
  }
  try {
    const content = await readFile(path.join(process.cwd(), "data", "lab", file), "utf-8");
    const ext = file.split(".").pop() ?? "json";
    return new NextResponse(content, {
      headers: {
        "Content-Type": TYPES[ext] ?? "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "dataset file missing" }, { status: 500 });
  }
}
