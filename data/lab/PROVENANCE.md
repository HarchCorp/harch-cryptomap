# Demo dataset provenance

This dataset is **generated** — do not edit by hand.

- Generator: `lab/export_demo.py` in
  [HarchCorp/harch-crypto-engine](https://github.com/HarchCorp/harch-crypto-engine)
  (v0.2.2)
- Command: `python3 lab/export_demo.py` → copies the JSON files and the
  Markdown report here (`scripts/refresh_demo.sh` does it in one step)
- **The convention is machine-enforced (chantier 46, 2026-12-05)**: this CI
  job clones the engine **at the exact tag recorded in `inventory.json`'s
  `engine` field**, re-exports the dataset and requires a faithful
  reproduction modulo declared per-run noise (`lab/check_sync.py` in the
  engine). The engine's CI runs the mirror check against this directory on
  every push. A failure here means a hand-edit, a partial refresh, or a pin
  to an unreleased engine version — regenerate; never patch by hand.
- Content: laboratory fixtures ONLY — certificates (RSA-1024/2048/3072,
  ECDSA P-256), JOSE artefacts (RS256/HS256 JWT, EC JWK), source files with
  deliberate cryptographic references, and one ephemeral local TLS endpoint.
  No third-party system, no real data.
- Locations use the portable `lab://` scheme — no host paths are embedded.
- The `report.json` scores are computed by the **Python engine** and are the
  reference for the application's TypeScript port (`src/lib/risk.ts`).
  Parity is enforced by `src/tests/risk-parity.test.ts` — including the
  canonical tie-break (score desc, then location, id) both engines share
  since engine v0.2.2 (curve-name KB entries mirrored).

## Files

| File | Content |
|---|---|
| `inventory.json` | normalized inventory (16 assets; collectors: certfile, jose, source, tls — the SSH collector emits no asset in this dataset) |
| `report.json` | prioritized queue + reasons + exposure summary (reference) |
| `cbom.json` | CBOM-flavoured export |
| `register.json` | the lab asset register (context used for scoring) |
| `report.md` | board-readable Markdown report |
| `graph.json` | system-level dependency graph — engine-emitted since v0.2.0, see below |

## graph.json — engine output since v0.2.0

`graph.json` is **emitted by the engine itself** since
`harch-crypto-engine/0.2.0` (`lab/export_demo.py`, schema
`harch-crypto-dependency-graph/1.0`; `engine` field inside the file says so):
34 nodes (9 systems, 16 asset nodes, 9 algorithms), 33 edges and 9
deprecation chains, with collector-grade evidence on every edge
(`asset-register`, `inventory`, `spki-sha256:…`, `issuer-dn-match`).
`scripts/refresh_demo.sh` copies it like the other dataset files.

- Asset node kinds follow the engine's inventory kinds; source-code assets are
  emitted with the kind `source-reference`, which the application normalizes
  to the contract kind `source` on parse (`ASSET_KIND_ALIASES` in
  `src/lib/graph.ts`).
- `scripts/gen_provisional_graph.py` is retained only as an **offline
  fallback** for regenerating a reduced graph without the engine at hand (no
  `issued_by`/`serves` edges, `key_match` only via the lab file-naming
  convention, evidence strings prefixed `provisional:`). It is not part of the
  normal engine → dataset flow any more.

Regenerate after any engine change:

```bash
./scripts/refresh_demo.sh   # engine repo -> this dataset, then run parity tests
```

Refresh policy: the dataset pins a **released** engine tag (the `engine`
field). Refresh after the engine release is out, not from unreleased `main`
— otherwise the CI clone of that tag cannot reproduce the dataset.
