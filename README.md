# Harch CryptoMap

The **product application** of the Harch Cryptographic Intelligence &
Post-Quantum Readiness branch (HarchCorp): a dashboard that shows where an
estate depends on cryptographic mechanisms, ranks that exposure against the
published NIST post-quantum timeline, and turns it into an exportable
migration queue.

**Status: laboratory prototype — in development.** This application renders
the engine-generated laboratory dataset. No client estate has been scanned,
no production product is deployed, and nothing here attempts to break, stress
or weaken any cryptographic mechanism. See the
[separation charter](https://harchsecurity.tech/en/crypto-intelligence).

## What is in this repository

| Route | Content |
|---|---|
| `/` | Product overview — what CryptoMap does, the published timeline, honest status |
| `/demo` | **The lab demo dashboard** — exposure KPIs, algorithm families, the justified priority queue, the system-level dependency graph (map + deprecation chains), the live context tuner, dependency register, exports |
| `/methodology` | The risk engine documented: fixed weights, knowledge base, NIST IR 8547 timeline, the evidence-based dependency-graph model, determinism |
| `/api/lab/<file>` | The engine-generated dataset over HTTP (inventory / report / CBOM / register / graph, allow-listed) |

Key implementation pieces:

- `src/lib/risk.ts` — the TypeScript port of the Python risk engine
  ([harch-crypto-engine](https://github.com/HarchCorp/harch-crypto-engine)
  `harch_crypto/risk.py`). Same knowledge base, same fixed weights, same pure
  functions. **Parity with the Python engine is enforced by tests** against
  the committed dataset (`src/tests/risk-parity.test.ts`).
- `data/lab/` — the demo dataset, generated end-to-end by the engine in the
  laboratory (provenance in `data/lab/PROVENANCE.md`; regenerate with
  `scripts/refresh_demo.sh`).
- The **context tuner** on `/demo` recomputes the queue live when the
  client-validated register changes (sensitivity / horizon / complexity) —
  deterministic, no server round-trip.

## Ecosystem

| Repository | Role |
|---|---|
| `HarchCorp/harch-security` | Corporate website + service offer (`harchsecurity.tech`) |
| `HarchCorp/harch-crypto-engine` | Discovery / risk / reporting engine (Python, stdlib only) |
| `HarchCorp/harch-cryptomap` | **This repository** — the product application |
| `HarchCorp/harch-crypto-lab` | Mathematical research laboratory (strictly separated) |
| `HarchCorp/harch-crypto-docs` | Ecosystem documentation, ADRs, methodology, runbooks |

Deployment target: `app.harchsecurity.tech` (Vercel — see
`docs` in harch-crypto-docs for the deployment runbook and the DNS records
that remain to be configured).

## Develop

```bash
bun install
bun run dev          # http://localhost:3000
bun run test         # TS/Python parity + determinism tests (vitest)
bun run lint         # eslint
bun run typecheck    # tsc --noEmit
bun run build        # production build
```

No database, no env vars, no external services at runtime — the application
is a pure front-end over the committed dataset plus one read-only API route.

## Regenerate the demo dataset

```bash
./scripts/refresh_demo.sh   # ../harch-crypto-engine -> data/lab + parity test
```

`data/lab/graph.json` is emitted by the engine itself since v0.2.0 (see
`data/lab/PROVENANCE.md`). `scripts/gen_provisional_graph.py` remains as an
offline fallback that derives a reduced graph from the committed dataset when
no engine checkout is at hand.

## Changelog

- **0.2.0 (2026-12-03)** — system-level dependency graph: KPI band,
  hand-rolled layered SVG map (systems → assets → algorithms, evidence-
  colored edges, acid-highlighted quantum-vulnerable algorithms),
  deprecation chains grouped by system with expandable justifications,
  graph.json dataset + API + export, methodology section on the graph model.
  The graph dataset is engine-emitted since v0.2.0 (34 nodes, 33 edges,
  9 chains, collector-grade edge evidence).
- **0.1.0 (2026-12-03)** — first release. Landing page, lab demo dashboard
  (KPIs, family donut, kind bars, priority queue with per-item
  justifications, live context tuner, dependency register, JSON/Markdown/CBOM
  exports), methodology page, dataset API, TS engine port with parity tests.

## License

Proprietary — (C) HarchCorp. All rights reserved.
