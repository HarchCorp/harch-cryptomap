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
for f in inventory.json report.json cbom.json register.json report.md; do
  cp "$ENGINE/lab/out/demo/$f" "$HERE/data/lab/$f"
done

echo "== parity test (TS port vs Python reference) =="
cd "$HERE"
bun run test
