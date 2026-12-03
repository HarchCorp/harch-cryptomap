# Demo dataset provenance

This dataset is **generated** — do not edit by hand.

- Generator: `lab/export_demo.py` in
  [HarchCorp/harch-crypto-engine](https://github.com/HarchCorp/harch-crypto-engine) (v0.1.0)
- Command: `python3 lab/export_demo.py` → copies the four JSON files and the
  Markdown report here (`scripts/refresh_demo.sh` does it in one step)
- Content: laboratory fixtures ONLY — certificates (RSA-1024, RSA-2048,
  ECDSA P-256), JOSE artefacts (RS256/HS256 JWT, EC JWK), source files with
  deliberate cryptographic references, and one ephemeral local TLS endpoint.
  No third-party system, no real data.
- Locations use the portable `lab://` scheme — no host paths are embedded.
- The `report.json` scores are computed by the **Python engine** and are the
  reference for the application's TypeScript port (`src/lib/risk.ts`).
  Parity is enforced by `src/tests/risk-parity.test.ts`.

## Files

| File | Content |
|---|---|
| `inventory.json` | normalized inventory (13 assets, 5 collectors) |
| `report.json` | prioritized queue + reasons + exposure summary (reference) |
| `cbom.json` | CBOM-flavoured export |
| `register.json` | the lab asset register (context used for scoring) |
| `report.md` | board-readable Markdown report |
| `graph.json` | system-level dependency graph — **provisional**, see below |

## graph.json — provisional (2026-12-03)

`graph.json` is NOT engine output yet. It is derived offline from the files
above by `scripts/gen_provisional_graph.py` (schema
`harch-crypto-dependency-graph/1.0`): systems from the register, assets from
the inventory, `key_match` edges only via the `<name>.pem` / `<name>.key`
naming convention (evidence `provisional:key-file-naming`). `issued_by` and
`serves` edges need collector evidence (SPKI hash, issuer DN) that does not
exist offline — they are absent. It will be **replaced by the engine's own
graph** when `lab/export_demo.py` emits it (`scripts/refresh_demo.sh` copies
it like the other files); the application parses any subset of the contract
and its tests make no provisional-specific assertions.

Regenerate after any engine change:

```bash
./scripts/refresh_demo.sh   # engine repo -> this dataset, then run parity tests
```
