#!/usr/bin/env bash
# Regenerate the laboratory demo dataset from the engine repository and
# verify TS/Python parity.
#
# Usage: ./scripts/refresh_demo.sh [path-to-harch-crypto-engine]
set -euo pipefail

ENGINE="${1:-../harch-crypto-engine}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"

if [ ! -f "$ENGINE/lab/export_demo.py" ]; then
  echo "engine not found at $ENGINE (pass the path as first argument)" >&2
  exit 1
fi

echo "== generating demo dataset from the engine =="
(cd "$ENGINE" && python3 lab/export_demo.py)

echo "== copying dataset =="
# every dataset file, graph.json included, is engine-emitted since v0.2.0;
# if a file is missing on the engine side we keep the current one (the
# provisional generator in scripts/gen_provisional_graph.py remains as an
# offline fallback for the graph specifically).
for f in inventory.json report.json cbom.json register.json report.md graph.json; do
  if [ -f "$ENGINE/lab/out/demo/$f" ]; then
    cp "$ENGINE/lab/out/demo/$f" "$HERE/data/lab/$f"
  else
    echo "note: $f not emitted by the engine — keeping the current file" >&2
  fi
done

echo "== parity test (TS port vs Python reference) =="
cd "$HERE"
bun run test
