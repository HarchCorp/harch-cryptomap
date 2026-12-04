# Cryptographic inventory and post-quantum exposure — lab report

_harch-crypto-engine v0.2.1 — defensive discovery. This document is generated from a scoped inventory; it contains no claim about breaking, stressing or weakening any cryptographic mechanism._

**Generated:** 2026-12-04 20:06 UTC  
**Scope:** lab:// (portable demo dataset)  
**Method:** NIST IR 8547 timeline (deprecation after 2030, disallowance after 2035); priorities computed by the documented, reproducible risk engine.

## 1. Executive summary

| Metric | Value |
|---|---|
| Cryptographic assets inventoried | 16 |
| Quantum-vulnerable mechanisms (Shor) | 13 |
| Keys below accepted minimum | 2 |
| Already post-quantum | 1 |

The estate depends on public-key mechanisms that NIST IR 8547 deprecates after 2030 and disallows after 2035. Data whose confidentiality must outlive those dates is exposed to harvest-now-decrypt-later collection today. The priorities below sequence the replacement work.

## 2. Inventory

| # | Kind | Algorithm | Key size | Location |
|---|---|---|---|---|
| 1 | certificate | rsaEncryption | 1024 | `lab://certs/legacy_payment_rsa1024.pem` |
| 2 | certificate | rsaEncryption | 3072 | `lab://certs/ca_root_rsa3072.pem` |
| 3 | private-key | rsa | 1024 | `lab://certs/legacy_payment_rsa1024.key` |
| 4 | source-reference | rsa | — | `lab://src/payments_service.py` |
| 5 | source-reference | rsa | — | `lab://src/legacy_gateway.js` |
| 6 | certificate | rsaEncryption | 2048 | `lab://certs/portal_rsa2048.pem` |
| 7 | source-reference | sha1 | — | `lab://src/legacy_gateway.js` |
| 8 | jwt | RS256 | — | `lab://tokens/session_rs256.json` |
| 9 | tls-endpoint | rsaEncryption | 2048 | `127.0.0.1:18443` |
| 10 | private-key | ec | 256 | `lab://certs/api_ecdsa_p256.key` |
| 11 | private-key | rsa | 3072 | `lab://certs/ca_root_rsa3072.key` |
| 12 | private-key | rsa | 2048 | `lab://certs/portal_rsa2048.key` |
| 13 | jwk | ES256 | — | `lab://tokens/keys_jwk.json` |
| 14 | certificate | id-ecPublicKey | 256 | `lab://certs/api_ecdsa_p256.pem` |
| 15 | jwt | HS256 | — | `lab://tokens/legacy_hs256.json` |
| 16 | source-reference | ml-kem | — | `lab://src/pqc_pilot.go` |

## 3. Priority queue

Score and deadline are computed by the documented risk engine (weights fixed in `harch_crypto/risk.py`; same input, same output).

| Rank | Score | Deadline | Asset | Why |
|---|---|---|---|---|
| 1 | 132 | 2030 | rsaEncryption `lab://certs/legacy_payment_rsa1024.pem` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 2 | 107 | 2030 | rsaEncryption `lab://certs/ca_root_rsa3072.pem` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 3 | 106 | 2030 | rsa `lab://certs/legacy_payment_rsa1024.key` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 4 | 103 | 2030 | rsa `lab://src/payments_service.py` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 5 | 96 | 2030 | rsa `lab://src/legacy_gateway.js` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 6 | 86 | 2030 | rsaEncryption `lab://certs/portal_rsa2048.pem` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 7 | 86 | 2030 | sha1 `lab://src/legacy_gateway.js` | SHA-1 in the signature path — disallowed after 2030 (NIST IR 8547) |
| 8 | 86 | 2030 | RS256 `lab://tokens/session_rs256.json` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 9 | 81 | 2030 | rsaEncryption `127.0.0.1:18443` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 10 | 81 | 2030 | ec `lab://certs/api_ecdsa_p256.key` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 11 | 81 | 2030 | rsa `lab://certs/ca_root_rsa3072.key` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 12 | 81 | 2030 | rsa `lab://certs/portal_rsa2048.key` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 13 | 81 | 2030 | ES256 `lab://tokens/keys_jwk.json` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 14 | 56 | 2030 | id-ecPublicKey `lab://certs/api_ecdsa_p256.pem` | quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2 |
| 15 | 20 | 2035 | HS256 `lab://tokens/legacy_hs256.json` | replacement complexity tier 2/3 — longer work starts earlier |
| 16 | 0 | — | ml-kem `lab://src/pqc_pilot.go` | post-quantum standard (FIPS 203/204/205) — no migration needed |

## 4. Dependencies

Each mechanism is tied to the data it protects and that data's confidentiality horizon, as validated in the asset register.

| Location | Protects | Sensitivity | Horizon |
|---|---|---|---|
| `lab://certs/legacy_payment_rsa1024.pem` | legacy cardholder data flows | 5/5 | 2036 |
| `lab://certs/ca_root_rsa3072.pem` | lab root of trust | 5/5 | 2036 |
| `lab://src/payments_service.py` | payment service key material | 5/5 | 2036 |
| `lab://src/legacy_gateway.js` | legacy gateway sessions | 4/5 | 2033 |
| `lab://certs/portal_rsa2048.pem` | customer portal sessions | 3/5 | 2032 |
| `lab://src/legacy_gateway.js` | legacy gateway sessions | 4/5 | 2033 |
| `lab://tokens/session_rs256.json` | portal session tokens | 3/5 | 2031 |
| `lab://certs/api_ecdsa_p256.pem` | internal API authentication | 2/5 | 2029 |
| `lab://tokens/legacy_hs256.json` | legacy mobile sessions | 2/5 | 2028 |
| `lab://src/pqc_pilot.go` | pqc pilot channel | 5/5 | 2040 |

## 5. Sequenced roadmap

- **Now – 6 months.** Replace broken mechanisms and undersized keys; freeze new deployments of quantum-vulnerable mechanisms for long-horizon data.
- **6 – 18 months.** Pilot hybrid key establishment (ML-KEM per FIPS 203) on the highest-sensitivity flows; build crypto agility into the two most complex dependencies.
- **18 – 36 months.** Migrate remaining quantum-vulnerable mechanisms ahead of the 2030 deprecation; verify against the 2031 federal signature deadline where applicable.

## 6. Dependency chains

When NIST IR 8547 deprecates quantum-vulnerable public-key mechanisms after 2030, these business systems are exposed through the paths below. Scores, deadlines and reasons come from the risk engine's existing results for the terminal asset of each chain.

| System | Exposure path | Score | Deadline | Paths |
|---|---|---|---|---|
| legacy cardholder data flows | legacy cardholder data flows → CN=legacy-payment.lab.harch → RSA 1024 | 132 | 2030 | 2 |
| customer portal sessions | customer portal sessions → CN=portal.lab.harch → CN=lab-root-ca.harch → RSA 3072 | 107 | 2030 | 2 |
| lab root of trust | lab root of trust → CN=lab-root-ca.harch → RSA 3072 | 107 | 2030 | 2 |
| legacy cardholder data flows | legacy cardholder data flows → CN=legacy-payment.lab.harch → CN=lab-root-ca.harch → RSA 3072 | 107 | 2030 | 2 |
| payment service key material | payment service key material → payments_service.py → RSA | 103 | 2030 | 1 |
| legacy gateway sessions | legacy gateway sessions → legacy_gateway.js → RSA | 96 | 2030 | 1 |
| customer portal sessions | customer portal sessions → CN=portal.lab.harch → RSA 2048 | 86 | 2030 | 2 |
| portal session tokens | portal session tokens → session_rs256.json → RSA | 86 | 2030 | 1 |
| internal API authentication | internal API authentication → CN=api.lab.harch → api_ecdsa_p256.key → EC 256 | 81 | 2030 | 2 |

_Laboratory report from the Harch Cryptographic Intelligence branch. The prototype runs on laboratory infrastructure only; commercial engagements run under written authorization on a scope defined with the client._
