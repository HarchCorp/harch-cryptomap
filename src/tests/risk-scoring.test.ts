/**
 * Scoring-branch unit tests — hand-computed vectors for the branches the
 * committed lab dataset does NOT exercise.
 *
 * The parity suite (risk-parity.test.ts) proves the TS port matches the
 * Python engine item by item on data/lab/report.json — but that dataset never
 * hits the unknown-algorithm, classically-broken, prefix-classification or
 * context-clamping branches. These vectors are hand-computed from the
 * documented fixed weights (W in src/lib/risk.ts) so a regression in any
 * branch is caught even before a dataset containing it exists. Where the
 * dataset does cover a branch (e.g. weak RSA-1024, horizon ≥ 2035), the
 * vector is cross-checked against a committed score.
 */
import { describe, expect, it } from "vitest";
import { CryptoAsset, classify, prioritize, score, summarize } from "@/lib/risk";

const CTX = { sensitivity: 3, horizon: 2030, complexity: 2 } as const;

/** Minimal full asset — score() only reads algorithm/signature/key_size, but
 * the CryptoAsset contract requires kind and location. */
const asset = (partial: Partial<CryptoAsset>): CryptoAsset => ({
  kind: "fixture",
  location: "lab://fixture",
  ...partial,
});

describe("classify — knowledge-base resolution", () => {
  it("resolves exact keys, signature field and space-stripped algorithm", () => {
    // classify lowercases before the KB lookup, so mixed-case inventory
    // values (e.g. "RSAEncryption") resolve through the lowercase KB keys /
    // the rsa prefix — same family, same weights.
    expect(classify({ algorithm: "RSAEncryption" }).entry?.family).toBe("rsa");
    expect(classify({ algorithm: "rsaEncryption" }).entry?.qv).toBe(true);
    // signature used when the algorithm field is absent (JOSE assets)
    expect(classify({ algorithm: null, signature: "RS256" }).entry?.family).toBe("rsa");
    // spaces stripped: "RSA " resolves like "rsa"
    const { entry } = classify({ algorithm: "RSA " });
    expect(entry?.family).toBe("rsa");
    expect(entry?.qv).toBe(true);
  });

  it("resolves documented prefixes onto their families", () => {
    // dilithium -> ML-DSA (FIPS 204)
    expect(classify({ algorithm: "dilithium3" }).entry?.nist).toBe("pqc_standard");
    // hyphenated SHA-1
    expect(classify({ algorithm: "sha-1" }).entry?.family).toBe("sha1");
    expect(classify({ algorithm: "sha-1" }).entry?.nist).toBe("disallowed_2030");
    // generic ec-prefixed name falls back onto the ec family
    expect(classify({ algorithm: "ecdsa", signature: null }).entry?.family).toBe("ec");
  });

  it("resolves parameterized PQC names onto their families (coordinated with the Python engine)", () => {
    // Coordinated alignment 2026-12-05 (roadmap rank 4), identical change in
    // harch-crypto-engine risk.py + unit vectors in its tests: parameterized
    // PQC names resolve to their family instead of "unknown" (the bare
    // "ml-" prefix key never existed in the KB).
    const vectors: Array<[string, string]> = [
      ["ml-kem-768", "ml-kem"],
      ["ml-kem-1024", "ml-kem"],
      ["ml-dsa-65", "ml-dsa"],
      ["ml-dsa-87", "ml-dsa"],
      ["slh-dsa-sha2-256s", "slh-dsa"],
      ["slh-dsa-shake-128s", "slh-dsa"],
    ];
    for (const [name, family] of vectors) {
      const { entry, algoKey } = classify({ algorithm: name });
      expect(entry?.family).toBe(family);
      expect(entry?.nist).toBe("pqc_standard");
      expect(entry?.qv).toBe(false);
      expect(entry?.min_ok).toBe(0);
      expect(algoKey).toBe(family);
    }
  });

  it("keeps a prefixed-but-unlisted name 'unknown' (e.g. ml-anything-else)", () => {
    // an ml- name whose family segment is NOT a KB family stays unknown —
    // the fallback remains honest for genuinely new schemes.
    const { entry, algoKey } = classify({ algorithm: "ml-totally-new" });
    expect(algoKey).toBe("ml-totally");
    expect(entry?.qv).toBe(false);
    expect(entry?.min_ok).toBe(0);
    expect(entry?.nist).toBe("unknown");
  });

  it("keeps hybrid TLS group names unclassified (transport-layer decision)", () => {
    // X25519MLKEM768 (hybrid TLS group, no separator): no prefix family
    // applies — the transport layer classifies composites, not the KB.
    expect(classify({ algorithm: "x25519mlkem768" }).entry).toBeNull();
  });

  it("resolves the seven KB entries the TS side was missing (v0.2.3 parity, chantier 53)", () => {
    // these existed in the Python KB but not here: an asset carrying one of
    // them scored 0 "unknown" in the product while the engine scored it
    const md5 = classify({ algorithm: "md5" });
    expect(md5.entry?.nist).toBe("broken"); // classically broken, not unknown
    expect(md5.entry?.family).toBe("md5");
    expect(md5.entry?.qv).toBe(false);
    for (const algo of ["dsa", "ssh-dss", "x25519", "x448", "ed448"] as const) {
      const { entry } = classify({ algorithm: algo });
      expect(entry?.qv, algo).toBe(true);
      expect(entry?.nist, algo).toBe("deprecated_2030");
    }
    expect(classify({ algorithm: "md5withrsaencryption" }).entry?.family).toBe("rsa");
    // DSS SSH host keys and X25519 endpoints are user-visible since engine
    // v0.2.3 records their wire properties — the families must match Python
    expect(classify({ algorithm: "ssh-dss" }).entry?.family).toBe("dsa");
    expect(classify({ algorithm: "x25519" }).entry?.family).toBe("x25519");
  });

  it("classifies case-insensitively through the KB fallback (v0.2.3, mirrors _KB_LOWER)", () => {
    // 'id-ecPublicKey' reached the KB only in exact case; a bare public key
    // carries no signature field to rescue it — the fallback mirrors the
    // engine's _KB_LOWER so both engines agree on every casing
    const bare = classify({ algorithm: "id-ecPublicKey" });
    expect(bare.entry?.family).toBe("ec");
    expect(bare.entry?.qv).toBe(true);
    expect(classify({ algorithm: "id-ecpublickey" }).entry?.family).toBe("ec");
    expect(classify({ algorithm: "RSAENCRYPTION" }).entry?.family).toBe("rsa");
  });

  it("returns no entry for a genuinely unknown algorithm", () => {
    expect(classify({ algorithm: "scrypt-magic" }).entry).toBeNull();
  });
});

describe("score — hand-computed vectors over the fixed weights", () => {
  it("unknown algorithm: zero, manual review", () => {
    const r = score(asset({ algorithm: "scrypt-magic" }), CTX);
    expect(r).toEqual({
      score: 0,
      deadline: null,
      reasons: ["unknown algorithm — manual review"],
    });
  });

  it("pqc standard: zero, no migration needed", () => {
    const r = score(asset({ algorithm: "ml-dsa", key_size: 65 }), CTX);
    expect(r.score).toBe(0);
    expect(r.deadline).toBeNull();
    expect(r.reasons).toEqual([
      "post-quantum standard (FIPS 203/204/205) — no migration needed",
    ]);
  });

  it("classically broken (3DES): 40 broken + context, deadline 2026", () => {
    const r = score(
      asset({ algorithm: "3des", key_size: 112 }),
      { sensitivity: 2, horizon: 2031, complexity: 3 }
    );
    // 40 (broken) + 12 (sens 2) + 15 (HNDL) + 5 (horizon > deadline 2026) + 12 (comp 3)
    expect(r.score).toBe(84);
    expect(r.deadline).toBe(2026);
    expect(r.reasons.some((x) => x.includes("classically broken"))).toBe(true);
    expect(r.reasons.some((x) => x.includes("exceeds the mechanism"))).toBe(true);
  });

  it("SHA-1 with a horizon below 2030: no HNDL contribution", () => {
    const r = score(
      asset({ algorithm: "sha1" }),
      { sensitivity: 1, horizon: 2029, complexity: 1 }
    );
    // 30 (SHA-1) + 6 (sens 1) + 4 (comp 1) — horizon 2029 < 2030 adds nothing
    expect(r.score).toBe(40);
    expect(r.deadline).toBe(2030);
    expect(r.reasons.some((x) => x.includes("harvest-now-decrypt-later"))).toBe(false);
  });

  it("weak key: quantum + weak-key + context (cross-checked: 106 like the lab RSA-1024 pattern)", () => {
    const r = score(
      asset({ algorithm: "rsaEncryption", key_size: 1024 }),
      CTX
    );
    // 40 (QV) + 25 (weak key) + 18 (sens 3) + 15 (HNDL 2030) + 8 (comp 2)
    expect(r.score).toBe(106);
    expect(r.deadline).toBe(2030);
    expect(r.reasons.some((x) => x.includes("below the accepted minimum (2048)"))).toBe(true);
  });

  it("horizon ≥ 2035 adds both HNDL weights (cross-checked: 107 like the lab RSA-2048/3072 chains)", () => {
    const r = score(
      asset({ algorithm: "rsa", key_size: 2048 }),
      { sensitivity: 5, horizon: 2036, complexity: 3 }
    );
    // 40 + 30 (sens 5) + 15 + 5 (≥ 2035) + 5 (2036 > deadline 2030) + 12 (comp 3)
    expect(r.score).toBe(107);
    expect(r.deadline).toBe(2030);
    expect(r.reasons.filter((x) => x.includes("harvest-now-decrypt-later")).length).toBe(1);
    expect(r.reasons.some((x) => x.includes("exceeds the mechanism"))).toBe(true);
  });

  it("clamps out-of-range context: sensitivity > 5, complexity < 1", () => {
    const r = score(
      asset({ algorithm: "rsa", key_size: 2048 }),
      { sensitivity: 99, horizon: 2041, complexity: 0 }
    );
    // 40 + 30 (sens clamped to 5) + 15 + 5 (≥ 2035) + 5 (2041 > 2030) + 4 (comp clamped to 1)
    expect(r.score).toBe(99);
    expect(r.deadline).toBe(2030);
  });

  it("truncates non-integer context values", () => {
    const r = score(
      asset({ algorithm: "rsa", key_size: 2048 }),
      { sensitivity: 4.7, horizon: 2030.9, complexity: 2.9 }
    );
    // 40 + 24 (sens trunc 4) + 15 (horizon trunc 2030) + 8 (comp trunc 2)
    expect(r.score).toBe(87);
  });

  it("classifies through the signature field and applies the weak-key weight", () => {
    const r = score(
      asset({ algorithm: null, signature: "RS256", key_size: 512 }),
      { sensitivity: 1, horizon: 2028, complexity: 1 }
    );
    // 40 (QV via rs256) + 25 (512 < 2048) + 6 + 4 — horizon 2028 adds nothing
    expect(r.score).toBe(75);
    expect(r.deadline).toBe(2030);
  });

  it("prefix-classified ec asset with a small key takes the weak-key weight", () => {
    const r = score(
      asset({ algorithm: "ecdsa", key_size: 192 }),
      { sensitivity: 2, horizon: 2030, complexity: 2 }
    );
    // 40 (QV) + 25 (192 < 256) + 12 + 15 + 8
    expect(r.score).toBe(100);
    expect(r.deadline).toBe(2030);
  });
});

describe("prioritize / summarize — register resolution and tallies", () => {
  it("resolves context through the asset id when the location is not registered", () => {
    const queue = prioritize(
      [
        {
          kind: "jwt",
          location: "lab://unregistered.json",
          id: "jwk-42",
          algorithm: "hs256",
        },
      ],
      { "jwk-42": { sensitivity: 3, horizon: 2030, complexity: 2 } }
    );
    // hmac: not qv, no deadline branch taken -> 18 + 15 + 8
    expect(queue).toHaveLength(1);
    expect(queue[0].score).toBe(41);
    expect(queue[0].rank).toBe(1);
    expect(queue[0].deadline).toBe(2035);
  });

  it("summarize tallies only via the reason markers the port emits", () => {
    const s = summarize(
      prioritize(
        [
          { kind: "x", location: "a", algorithm: "scrypt-magic" },
          { kind: "x", location: "b", algorithm: "ml-kem" },
          { kind: "x", location: "c", algorithm: "rsa", key_size: 1024 },
        ],
        {}
      )
    );
    expect(s.total).toBe(3);
    expect(s.quantumVulnerable).toBe(1);
    expect(s.weakKeys).toBe(1);
    expect(s.alreadyPqc).toBe(1);
  });
});

describe("prioritize — canonical tie-break (chantier 46 parity)", () => {
  it("orders equal scores by location, never by input order", () => {
    // mirror of _tiebreak in harch_crypto/risk.py — the queue is a
    // reproducible contract: ties break by (location, id), not by the
    // filesystem-dependent input order.
    const make = (loc: string): CryptoAsset => ({
      kind: "private-key",
      location: loc,
      algorithm: "rsa",
      key_size: 2048,
    });
    const ctx = { sensitivity: 3, horizon: 2032, complexity: 2 };
    const ab = prioritize([make("lab://a"), make("lab://b")], {
      "lab://a": ctx,
      "lab://b": ctx,
    });
    const ba = prioritize([make("lab://b"), make("lab://a")], {
      "lab://a": ctx,
      "lab://b": ctx,
    });
    expect(ab.map((x) => x.asset.location)).toEqual(["lab://a", "lab://b"]);
    expect(ba.map((x) => x.asset.location)).toEqual(["lab://a", "lab://b"]);
    expect(ba.map((x) => x.rank)).toEqual([1, 2]);
  });

  it("falls back to id when location is absent (engine order: location, id)", () => {
    const make = (id: string): CryptoAsset => ({
      kind: "private-key",
      location: "",
      algorithm: "rsa",
      key_size: 2048,
      id,
    } as CryptoAsset);
    const q = prioritize([make("k2"), make("k1")], {});
    expect(q.map((x) => (x.asset as { id?: string }).id)).toEqual(["k1", "k2"]);
    expect(q.map((x) => x.rank)).toEqual([1, 2]);
  });
});

describe("classify — curve-only JWK names (chantier 49 parity)", () => {
  it("resolves JOSE crv / SEC2 curve names onto the ec family", () => {
    // mirror of the engine KB entries (harch_crypto/risk.py, v0.2.2):
    // a JWK with crv but no alg is captured with the curve name as its
    // algorithm — it must classify as quantum-vulnerable ec, not "unknown".
    for (const name of ["P-256", "P-384", "P-521", "secp256r1", "prime256v1",
                        "secp256k1", "secp384r1", "secp521r1"]) {
      const { entry } = classify({ algorithm: name });
      expect(entry?.family).toBe("ec");
      expect(entry?.qv).toBe(true);
      expect(entry?.nist).toBe("deprecated_2030");
    }
  });

  it("scores a crv-only JWK as quantum-vulnerable with the 2030 deadline", () => {
    // no key_size is captured for a crv-only JWK — no weak-key claim, but
    // the mechanism is flagged (same vector as the engine test)
    const r = score({ kind: "jwk", location: "lab://keys.json", algorithm: "P-256" },
                    { sensitivity: 3, horizon: 2032, complexity: 2 });
    expect(r.deadline).toBe(2030);
    expect(r.reasons.some((x) => x.includes("quantum-vulnerable"))).toBe(true);
    expect(r.reasons.some((x) => x.includes("below the accepted minimum"))).toBe(false);
    expect(r.score).toBeGreaterThan(0);
  });
});
