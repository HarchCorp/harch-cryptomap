/**
 * Dependency-graph tests — parser strictness, forward compatibility and the
 * pure view functions, against hand-computed fixtures.
 *
 * data/lab/graph.json is engine-emitted since v0.2.0 (scripts/gen_provisional_
 * graph.py is only an offline fallback); the smoke test therefore asserts
 * schema-level properties only, so any engine-generated replacement passes
 * unchanged.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DependencyGraph,
  GRAPH_SCHEMA,
  chainsByFamily,
  chainsBySystem,
  edgesByType,
  graphKpis,
  parseGraph,
} from "@/lib/graph";

/** Synthetic graph exercising ALL five edge types, an unused system, an
 *  unknown node type + unknown edge type (forward compat), and chains out
 *  of order. Hand-computable. Typed loosely on purpose: the fixture must
 *  be able to express contract violations. */
type RawDoc = {
  schema: string;
  engine: string;
  generated_at: string;
  nodes: Record<string, unknown>[];
  edges: Record<string, unknown>[];
  chains: unknown[];
};

const FIXTURE: RawDoc = {
  schema: GRAPH_SCHEMA,
  engine: "test/1.0",
  generated_at: "2026-12-03T00:00:00+00:00",
  nodes: [
    { id: "sys:portal", type: "system", label: "portal" },
    { id: "sys:admin", type: "system", label: "admin console" },
    { id: "sys:idle", type: "system", label: "idle system" },
    {
      id: "asset:cert", type: "certificate", label: "CN=cert",
      location: "lab://cert.pem", algorithm: "rsaEncryption", key_size: 2048,
    },
    {
      id: "asset:key", type: "private-key", label: "key",
      location: "lab://cert.key", algorithm: "rsa", key_size: 2048,
    },
    {
      id: "asset:endpoint", type: "tls-endpoint", label: "api:443",
      location: "lab://api:443", algorithm: "rsaEncryption",
    },
    {
      id: "asset:ca", type: "certificate", label: "CN=ca",
      location: "lab://ca.pem", algorithm: "rsaEncryption", key_size: 4096,
    },
    {
      id: "algo:rsa-2048", type: "algorithm", label: "RSA 2048",
      family: "rsa", key_size: 2048, quantum_vulnerable: true,
    },
    {
      id: "algo:rsa-4096", type: "algorithm", label: "RSA 4096",
      family: "rsa", key_size: 4096, quantum_vulnerable: true,
    },
    { id: "algo:aes", type: "algorithm", label: "AES", family: "aes" },
    { id: "hsm:1", type: "hsm", label: "future node type" },
  ],
  edges: [
    { from: "sys:portal", to: "asset:cert", type: "protects", evidence: "asset-register" },
    { from: "sys:portal", to: "asset:key", type: "protects", evidence: "asset-register" },
    { from: "sys:admin", to: "asset:endpoint", type: "protects", evidence: "asset-register" },
    { from: "asset:cert", to: "asset:key", type: "key_match", evidence: "spki-sha256:abcdef123456" },
    { from: "asset:cert", to: "asset:ca", type: "issued_by", evidence: "issuer-dn-match" },
    { from: "asset:endpoint", to: "asset:cert", type: "serves", evidence: "spki-sha256:abcdef123456" },
    { from: "asset:cert", to: "algo:rsa-2048", type: "uses_algorithm", evidence: "inventory" },
    { from: "asset:key", to: "algo:rsa-2048", type: "uses_algorithm", evidence: "inventory" },
    { from: "asset:ca", to: "algo:rsa-4096", type: "uses_algorithm", evidence: "inventory" },
    // unknown edge type — must be ignored gracefully
    { from: "sys:portal", to: "asset:cert", type: "managed_by", evidence: "future" },
    // known edge type touching the unknown node type — dropped with the node
    { from: "sys:portal", to: "hsm:1", type: "protects", evidence: "future" },
  ],
  chains: [
    {
      system: "sys:admin", trigger: "quantum-deprecation", deadline: 2030,
      path: ["sys:admin", "asset:endpoint", "asset:cert", "algo:rsa-2048"],
      score: 70, reasons: ["r1"], paths_count: 2,
    },
    {
      system: "sys:portal", trigger: "quantum-deprecation", deadline: 2030,
      path: ["sys:portal", "asset:cert", "algo:rsa-2048"],
      score: 90, reasons: ["r2"], paths_count: 3,
    },
    {
      system: "sys:portal", trigger: "quantum-deprecation", deadline: 2030,
      path: ["sys:portal", "asset:key", "algo:rsa-2048"],
      score: 50, reasons: ["r3"], paths_count: 3,
    },
  ],
};

function clone(v: RawDoc): RawDoc {
  return JSON.parse(JSON.stringify(v)) as RawDoc;
}

describe("parseGraph", () => {
  it("parses the valid fixture with all five edge types", () => {
    const g = parseGraph(FIXTURE);
    // 11 raw nodes, but the unknown "hsm" type is dropped
    expect(g.nodes).toHaveLength(10);
    // 11 raw edges, but the unknown type and the hsm-touching edge are dropped
    expect(g.edges).toHaveLength(9);
    expect(g.chains).toHaveLength(3);
    expect(g.schema).toBe(GRAPH_SCHEMA);
    expect(g.engine).toBe("test/1.0");
    const types = new Set(g.edges.map((e) => e.type));
    expect([...types].sort()).toEqual([
      "issued_by", "key_match", "protects", "serves", "uses_algorithm",
    ]);
  });

  it("normalizes nodes and keeps optional fields accessible", () => {
    const g = parseGraph(FIXTURE);
    const cert = g.nodes.find((n) => n.id === "asset:cert");
    expect(cert && cert.type === "certificate" && cert.key_size).toBe(2048);
    const aes = g.nodes.find((n) => n.id === "algo:aes");
    // quantum_vulnerable missing in the fixture — tolerated, defaults false
    expect(aes && aes.type === "algorithm" && aes.quantum_vulnerable).toBe(false);
  });

  it("rejects a duplicate node id", () => {
    const raw = clone(FIXTURE);
    raw.nodes.push({ id: "sys:portal", type: "system", label: "collision" });
    expect(() => parseGraph(raw)).toThrow(/duplicate node id/);
  });

  it("rejects a wrong schema string", () => {
    const raw = clone(FIXTURE);
    raw.schema = "harch-crypto-dependency-graph/0.9";
    expect(() => parseGraph(raw)).toThrow(/schema/);
  });

  it("rejects an edge endpoint that does not exist", () => {
    const raw = clone(FIXTURE);
    raw.edges.push({ from: "sys:portal", to: "asset:ghost", type: "protects", evidence: "x" });
    expect(() => parseGraph(raw)).toThrow(/missing node/);
  });

  it("tolerates missing optional fields on nodes and chains", () => {
    const raw = clone(FIXTURE);
    // node without label -> falls back to id; algorithm without key_size
    raw.nodes.push({ id: "asset:bare", type: "jwt", location: "lab://b.json" });
    raw.edges.push({ from: "sys:portal", to: "asset:bare", type: "protects" });
    // chain without trigger/reasons/paths_count/deadline
    raw.chains.push({ system: "sys:portal", path: ["sys:portal", "asset:bare"], score: 1 });
    // missing chains array entirely is also fine
    const g = parseGraph(raw);
    const bare = g.nodes.find((n) => n.id === "asset:bare");
    expect(bare?.label).toBe("asset:bare");
    expect(bare?.type === "jwt" && bare.algorithm).toBeNull();
    const bareChain = g.chains.find((c) => c.path.includes("asset:bare"));
    expect(bareChain?.reasons).toEqual([]);
    expect(bareChain?.paths_count).toBeNull();
    expect(bareChain?.deadline).toBeNull();
    expect(parseGraph({ ...clone(FIXTURE), chains: undefined }).chains).toEqual([]);
  });

  it("normalizes the engine's `source-reference` kind to the contract's `source`", () => {
    // engine v0.2.0 passes the raw inventory kind through; the parser must
    // keep the node (with its edges) instead of silently dropping it —
    // dropping it loses real assets from the map.
    const raw = clone(FIXTURE);
    raw.nodes.push({
      id: "asset:src", type: "source-reference", label: "svc.py",
      location: "lab://src/svc.py", algorithm: "rsa", key_size: 2048,
    });
    raw.edges.push({ from: "sys:portal", to: "asset:src", type: "protects", evidence: "asset-register" });
    raw.edges.push({ from: "asset:src", to: "algo:rsa-2048", type: "uses_algorithm", evidence: "inventory" });
    const g = parseGraph(raw);
    const src = g.nodes.find((n) => n.id === "asset:src");
    expect(src?.type).toBe("source");
    if (src?.type === "source") {
      expect(src.location).toBe("lab://src/svc.py");
      expect(src.algorithm).toBe("rsa");
    }
    expect(g.edges.some((e) => e.from === "asset:src" && e.type === "uses_algorithm")).toBe(true);
  });

  it("parses the engine v0.2.3 kinds (public-key, ssh-host-key) — chantier 53", () => {
    // engine 0.2.3 adds the `public-key` kind (PEM SPKI + OpenSSH .pub) and
    // gives ssh-host-key endpoints SPKI fingerprints — both must parse and
    // keep their edges (additive contract extension, ADR-E007).
    const raw = clone(FIXTURE);
    raw.nodes.push({
      id: "asset:portal.pub", type: "public-key", label: "portal_rsa2048.pub",
      location: "lab://pubkeys/portal_rsa2048.pub", algorithm: "ssh-rsa", key_size: 2048,
    });
    raw.nodes.push({
      id: "asset:ssh-host", type: "ssh-host-key", label: "host.harch:22",
      location: "host.harch:22", algorithm: "ssh-rsa", key_size: 2048,
    });
    raw.edges.push({ from: "asset:cert", to: "asset:portal.pub", type: "key_match", evidence: "spki-sha256:abcdef123456" });
    raw.edges.push({ from: "asset:portal.pub", to: "asset:key", type: "key_match", evidence: "spki-sha256:abcdef123456" });
    raw.edges.push({ from: "asset:ssh-host", to: "asset:cert", type: "serves", evidence: "spki-sha256:abcdef123456" });
    const g = parseGraph(raw);
    const pub = g.nodes.find((n) => n.id === "asset:portal.pub");
    const ssh = g.nodes.find((n) => n.id === "asset:ssh-host");
    expect(pub?.type).toBe("public-key");
    expect(ssh?.type).toBe("ssh-host-key");
    expect(g.edges.some((e) => e.from === "asset:ssh-host" && e.type === "serves")).toBe(true);
    // the key_match chain cert -> public key -> private key survives
    expect(g.edges.filter((e) => e.type === "key_match")).toHaveLength(3);
  });

  it("drops malformed chain entries instead of throwing", () => {
    const raw = clone(FIXTURE);
    raw.chains.push({ system: "sys:portal", path: [] }); // empty path
    raw.chains.push({ path: ["sys:portal"] }); // missing system
    raw.chains.push("not an object");
    const g = parseGraph(raw);
    expect(g.chains).toHaveLength(3);
  });
});

describe("graphKpis — exact math on the hand-computed fixture", () => {
  it("counts systems, affected systems, chains, worst system, families", () => {
    const g = parseGraph(FIXTURE);
    const k = graphKpis(g);
    // 3 system nodes; portal + admin appear in chains, idle does not
    expect(k.systemsTotal).toBe(3);
    expect(k.systemsAffected).toBe(2);
    expect(k.chainsTotal).toBe(3);
    expect(k.worstSystem).toBe("sys:portal"); // max chain score 90 (vs admin 70)
    expect(k.worstSystemScore).toBe(90);
    // quantum-vulnerable families present: rsa only (aes is not qv)
    expect(k.vulnerableAlgorithms).toBe(1);
  });

  it("returns zeroed KPIs for a graph without chains", () => {
    const g = parseGraph({ ...clone(FIXTURE), chains: [] });
    const k = graphKpis(g);
    expect(k.systemsAffected).toBe(0);
    expect(k.chainsTotal).toBe(0);
    expect(k.worstSystem).toBeNull();
    expect(k.worstSystemScore).toBe(0);
  });
});

describe("chainsBySystem / chainsByFamily / edgesByType", () => {
  it("groups chains by system, worst system first, chains score-desc", () => {
    const g = parseGraph(FIXTURE);
    const groups = chainsBySystem(g);
    expect(groups.map((x) => x.systemId)).toEqual(["sys:portal", "sys:admin"]);
    expect(groups[0].systemLabel).toBe("portal");
    expect(groups[0].chains.map((c) => c.score)).toEqual([90, 50]);
    expect(groups[1].chains.map((c) => c.score)).toEqual([70]);
  });

  it("groups chains by terminal algorithm family, worst score first", () => {
    const g = parseGraph(FIXTURE);
    const groups = chainsByFamily(g);
    expect(groups).toHaveLength(1); // every chain ends at an rsa algorithm
    expect(groups[0].family).toBe("rsa");
    expect(groups[0].chains.map((c) => c.score)).toEqual([90, 70, 50]);
  });

  it("counts edges per contract type", () => {
    const g = parseGraph(FIXTURE);
    expect(edgesByType(g)).toEqual({
      protects: 3,
      key_match: 1,
      issued_by: 1,
      serves: 1,
      uses_algorithm: 3,
    });
  });
});

describe("sorting determinism", () => {
  it("produces the same order regardless of chain input order", () => {
    const a = parseGraph(FIXTURE);
    const shuffled = clone(FIXTURE);
    shuffled.chains.reverse();
    const b = parseGraph(shuffled);
    const key = (g: DependencyGraph) =>
      chainsBySystem(g).flatMap((gr) => gr.chains.map((c) => `${gr.systemId}:${c.score}`));
    expect(key(a)).toEqual(key(b));
  });

  it("breaks worst-system score ties by system id, ascending", () => {
    const raw = clone(FIXTURE);
    raw.chains = [
      { system: "sys:zzz", trigger: "t", deadline: 2030, path: ["sys:zzz", "algo:aes"], score: 90, reasons: [] },
      { system: "sys:aaa", trigger: "t", deadline: 2030, path: ["sys:aaa", "algo:aes"], score: 90, reasons: [] },
    ];
    const k = graphKpis(parseGraph(raw));
    expect(k.worstSystem).toBe("sys:aaa");
  });
});

describe("smoke — the committed lab graph parses (schema level only)", () => {
  it("parses data/lab/graph.json and keeps contract invariants", () => {
    const raw = JSON.parse(
      readFileSync(join(process.cwd(), "data", "lab", "graph.json"), "utf-8")
    );
    const g = parseGraph(raw);
    expect(g.schema).toBe(GRAPH_SCHEMA);
    expect(g.nodes.length).toBeGreaterThan(0);
    expect(g.chains.length).toBeGreaterThan(0);
    // the contract sorts chains by score desc — non-increasing regardless of
    // which side (provisional generator or engine) produced the file
    const scores = g.chains.map((c) => c.score);
    expect([...scores].sort((x, y) => y - x)).toEqual(scores);
    // every chain path starts at its own system node
    for (const c of g.chains) {
      expect(c.path[0]).toBe(c.system);
    }
    // the committed dataset must survive parsing WITHOUT data loss: the
    // graceful-drop mechanism exists for hypothetical future concepts, not
    // for kinds the current engine actually emits. If this fails after a
    // dataset refresh, the parser dropped nodes the engine shipped — teach it
    // the new kind instead of adjusting this assertion.
    expect(g.nodes.length).toBe(raw.nodes.length);
    expect(g.edges.length).toBe(raw.edges.length);
  });
});
