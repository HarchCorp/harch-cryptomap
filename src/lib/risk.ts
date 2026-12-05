/**
 * Harch CryptoMap — risk engine, TypeScript port.
 *
 * Exact port of `harch_crypto/risk.py` (HarchCorp/harch-crypto-engine v0.1.0).
 * Same knowledge base, same fixed weights, same pure functions — same input,
 * same output. Parity is enforced by `src/tests/risk-parity.test.ts` against
 * the Python-generated dataset in `data/lab/report.json`.
 *
 * DEFENSIVE ONLY: it classifies published properties of algorithms; it never
 * attempts to break, stress or weaken anything.
 *
 * Sources for the knowledge base (publications, not claims):
 *  - NIST IR 8547 (final, 2026-10-27): quantum-vulnerable public-key algorithms
 *    deprecated after 2030 at ANY key size; disallowed after 2035. SHA-1
 *    disallowed after 2030 in FIPS-validated modules.
 *  - FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA): the PQC
 *    standards an estate migrates TO.
 */

export interface CryptoAsset {
  kind: string;
  location: string;
  algorithm?: string | null;
  key_size?: number | null;
  signature?: string | null;
  protocol?: string | null;
  cipher?: string | null;
  expires?: string | null;
  subject?: string | null;
  curve?: string | null;
  error?: string | null;
  key_id?: string | null;
  key_type?: string | null;
  language?: string | null;
  occurrences?: number | null;
  source?: string | null;
  [k: string]: unknown;
}

export interface AssetContext {
  protects?: string;
  /** 1-5 */
  sensitivity?: number;
  /** confidentiality horizon, year */
  horizon?: number;
  /** 1-3 */
  complexity?: number;
}

export interface KBEntry {
  family: string;
  qv: boolean;
  min_ok: number;
  nist: string;
}

export type NistStatus =
  | "ok"
  | "deprecated_2030"
  | "disallowed_2030"
  | "disallowed_2035"
  | "broken"
  | "pqc_standard";

/** Knowledge base — published properties only. */
export const KB: Record<string, KBEntry> = {
  rsaEncryption: { family: "rsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  rsa: { family: "rsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  "id-ecPublicKey": { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  ec: { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  "ecdsa-with-sha256": { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  ed25519: { family: "ed25519", qv: true, min_ok: 256, nist: "deprecated_2030" },
  "ssh-ed25519": { family: "ed25519", qv: true, min_ok: 256, nist: "deprecated_2030" },
  "ssh-rsa": { family: "rsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  dh: { family: "dh", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  rs256: { family: "rsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  es256: { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  hs256: { family: "hmac", qv: false, min_ok: 256, nist: "ok" },
  sha1: { family: "sha1", qv: false, min_ok: 0, nist: "disallowed_2030" },
  sha256withrsaencryption: { family: "rsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  sha1withrsaencryption: { family: "rsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  // v0.2.3 parity (chantier 53): these seven entries existed in the Python
  // KB but not here — an asset whose algorithm is one of them scored 0 as
  // "unknown" in the product while the engine scored it (md5 = classically
  // broken, dsa/ssh-dss = quantum-vulnerable, x25519/x448/ed448 =
  // quantum-vulnerable). Same published properties on both sides.
  "md5withrsaencryption": { family: "rsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  md5: { family: "md5", qv: false, min_ok: 0, nist: "broken" },
  dsa: { family: "dsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  "ssh-dss": { family: "dsa", qv: true, min_ok: 2048, nist: "deprecated_2030" },
  x25519: { family: "x25519", qv: true, min_ok: 256, nist: "deprecated_2030" },
  x448: { family: "x448", qv: true, min_ok: 448, nist: "deprecated_2030" },
  ed448: { family: "ed25519", qv: true, min_ok: 448, nist: "deprecated_2030" },
  sha2: { family: "sha2", qv: false, min_ok: 0, nist: "ok" },
  "sha-256": { family: "sha2", qv: false, min_ok: 0, nist: "ok" },
  aes: { family: "aes", qv: false, min_ok: 128, nist: "ok" },
  "3des": { family: "3des", qv: false, min_ok: 0, nist: "broken" },
  "ml-kem": { family: "ml-kem", qv: false, min_ok: 0, nist: "pqc_standard" },
  "ml-dsa": { family: "ml-dsa", qv: false, min_ok: 0, nist: "pqc_standard" },
  "slh-dsa": { family: "slh-dsa", qv: false, min_ok: 0, nist: "pqc_standard" },
  // Curve names (JOSE "crv", SEC2/OID names) — mirror of the engine KB
  // (chantier 49 / engine finding 4): a JWK with crv but no alg is captured
  // with the curve name as its algorithm; without these entries it scored
  // 0 as "unknown" despite being a quantum-vulnerable public-key mechanism.
  "p-256": { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  "p-384": { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  "p-521": { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  secp256r1: { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  prime256v1: { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  secp256k1: { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  secp384r1: { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
  secp521r1: { family: "ec", qv: true, min_ok: 256, nist: "deprecated_2030" },
};

export const NIST_DATES: Record<string, number | null> = {
  ok: 2035,
  deprecated_2030: 2030,
  disallowed_2030: 2030,
  disallowed_2035: 2035,
  broken: 2026,
  pqc_standard: null,
};

/** Scoring weights — fixed, documented, reproducible. */
export const W = {
  QUANTUM: 40,
  WEAK_KEY: 25,
  BROKEN: 40,
  SHA1: 30,
  SENSITIVITY: 6,
  HNDL: 15,
  HNDL_2035: 5,
  COMPLEXITY: 4,
  PQC: 0,
} as const;

/** Minimal asset shape needed for classification. */
export interface ClassifiableAsset {
  algorithm?: string | null;
  signature?: string | null;
}

/** Case-insensitive view of the KB — mirrors the engine's _KB_LOWER. */
const KB_LOWER: Record<string, KBEntry> = Object.fromEntries(
  Object.entries(KB).map(([k, v]) => [k.toLowerCase(), v]),
);

/** Map an inventory asset onto the knowledge base. */
export function classify(asset: ClassifiableAsset): { entry: KBEntry | null; algoKey: string } {
  const algo = (asset.algorithm ?? "").toLowerCase();
  const sig = (asset.signature ?? "").toLowerCase();
  for (const key of [algo, sig, algo.replace(/ /g, "")]) {
    if (key in KB) return { entry: KB[key], algoKey: key };
    // case-insensitive fallback (v0.2.3, mirrors the engine's _KB_LOWER):
    // "id-ecPublicKey"/"rsaEncryption" reached the KB only in exact case,
    // and a bare public key carries no signature field to rescue it
    if (key in KB_LOWER) return { entry: KB_LOWER[key], algoKey: key };
  }
  // families by prefix
  // (coordinated alignment 2026-12-05, roadmap rank 4: parameterized PQC
  // names must resolve to their family — ml-kem-768 → ml-kem, ml-dsa-65 →
  // ml-dsa, slh-dsa-sha2-256s → slh-dsa — instead of falling to "unknown"
  // because the bare prefix key "ml-" does not exist in the KB; identical in
  // harch-crypto-engine risk.py.)
  for (const prefix of ["rsa", "ec", "ed25519", "dilithium", "ml-", "slh-dsa", "sha1", "sha-1"]) {
    if (algo.startsWith(prefix)) {
      let fam = prefix === "dilithium" ? "ml-dsa" : prefix === "sha-1" ? "sha1" : prefix;
      if (prefix === "ml-") fam = algo.split("-").slice(0, 2).join("-");
      const entry = KB[fam] ?? { family: algo, qv: false, min_ok: 0, nist: "unknown" };
      return { entry, algoKey: fam };
    }
  }
  return { entry: null, algoKey: algo };
}

export interface ScoreResult {
  score: number;
  deadline: number | null;
  reasons: string[];
}

/** Score one asset. Pure function, no side effects. */
export function score(asset: CryptoAsset, ctx: AssetContext): ScoreResult {
  const { entry } = classify(asset);
  const reasons: string[] = [];
  if (!entry) {
    return { score: 0, deadline: null, reasons: ["unknown algorithm — manual review"] };
  }
  if (entry.nist === "pqc_standard") {
    return { score: W.PQC, deadline: null, reasons: ["post-quantum standard (FIPS 203/204/205) — no migration needed"] };
  }

  let s = 0;
  const deadline = NIST_DATES[entry.nist] ?? null;

  if (entry.qv) {
    s += W.QUANTUM;
    reasons.push(
      "quantum-vulnerable public-key mechanism (Shor) — deprecated after 2030, disallowed after 2035 (NIST IR 8547)"
    );
  }
  if (entry.nist === "broken") {
    s += W.BROKEN;
    reasons.push("classically broken mechanism — replace immediately");
  }
  if (entry.family === "sha1" || entry.nist === "disallowed_2030") {
    s += W.SHA1;
    reasons.push("SHA-1 in the signature path — disallowed after 2030 (NIST IR 8547)");
  }
  const bits = asset.key_size ?? 0;
  if (entry.min_ok && bits && bits < entry.min_ok) {
    s += W.WEAK_KEY;
    reasons.push(
      `key size ${bits} below the accepted minimum (${entry.min_ok}) for ${entry.family}`
    );
  }

  const sens = Math.min(5, Math.max(1, Math.trunc(ctx.sensitivity ?? 3)));
  s += W.SENSITIVITY * sens;
  const horizon = Math.trunc(ctx.horizon ?? 2030);
  if (horizon >= 2030) {
    s += W.HNDL;
    reasons.push(
      `protected data must stay confidential past ${horizon} — harvest-now-decrypt-later exposure`
    );
    if (horizon >= 2035) s += W.HNDL_2035;
  }
  if (deadline && horizon > deadline) {
    s += W.HNDL_2035;
    reasons.push(
      `confidentiality horizon (${horizon}) exceeds the mechanism's disallowance date`
    );
  }
  const comp = Math.min(3, Math.max(1, Math.trunc(ctx.complexity ?? 2)));
  s += W.COMPLEXITY * comp;
  reasons.push(`replacement complexity tier ${comp}/3 — longer work starts earlier`);

  return { score: s, deadline, reasons };
}

export interface QueueItem {
  rank: number;
  asset: CryptoAsset;
  ctx: AssetContext;
  score: number;
  deadline: number | null;
  reasons: string[];
}

/** Canonical total order for equal scores — mirror of `_tiebreak` in the
 * Python engine (harch_crypto/risk.py): score desc, then location asc, then
 * id asc. Ties must NOT keep input order — upstream input order is
 * filesystem-scan dependent, and the queue is reproducible by contract.
 * (ASCII-safe string compare: JS compares UTF-16 units, Python code points;
 * identical for the ASCII locations the engine emits.) */
const tiebreak = (a: QueueItem, b: QueueItem): number => {
  const cmp = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);
  return (
    b.score - a.score ||
    cmp(String(a.asset.location ?? ""), String(b.asset.location ?? "")) ||
    cmp(String((a.asset as { id?: string }).id ?? ""),
        String((b.asset as { id?: string }).id ?? ""))
  );
};

/** register: location (or asset id) -> context. Returns the ordered queue. */
export function prioritize(assets: CryptoAsset[], register: Record<string, AssetContext>): QueueItem[] {
  const out = assets.map((a) => {
    const ctx = register[a.location] ?? register[String((a as { id?: string }).id ?? "")] ?? {};
    const r = score(a, ctx);
    return { rank: 0, asset: a, ctx, ...r };
  });
  out.sort(tiebreak);
  out.forEach((item, i) => {
    item.rank = i + 1;
  });
  return out;
}

export interface ExposureSummary {
  total: number;
  quantumVulnerable: number;
  weakKeys: number;
  alreadyPqc: number;
}

export function summarize(queue: QueueItem[]): ExposureSummary {
  const has = (x: QueueItem, needle: string) => x.reasons.some((r) => r.includes(needle));
  return {
    total: queue.length,
    quantumVulnerable: queue.filter((x) => has(x, "quantum-vulnerable")).length,
    weakKeys: queue.filter((x) => has(x, "below the accepted minimum")).length,
    alreadyPqc: queue.filter((x) => has(x, "post-quantum standard")).length,
  };
}
