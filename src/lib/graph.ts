/**
 * Harch CryptoMap — system-level cryptographic dependency graph.
 *
 * Types, parser and pure utilities over the engine's dependency-graph export
 * (schema `harch-crypto-dependency-graph/1.0`, emitted by
 * harch-crypto-engine `lab/export_demo.py` since v0.2.0 — see
 * data/lab/PROVENANCE.md; `scripts/gen_provisional_graph.py` remains as an
 * offline fallback that derives a reduced graph without the engine).
 *
 * Field names follow the frozen JSON contract verbatim (snake_case), like the
 * other dataset views in `lib/data.ts`.
 *
 * The parser is strict about structure (schema string, unique node ids, edge
 * endpoints must exist) and lenient about content: unknown node types, unknown
 * edge types and missing optional fields are tolerated so a newer engine can
 * add concepts without breaking this application. Known kinds emitted under
 * an alias (see ASSET_KIND_ALIASES) are normalized to the contract kind.
 * Direction convention: "from" depends on "to".
 */

export const GRAPH_SCHEMA = "harch-crypto-dependency-graph/1.0";

/** Asset node types — the inventory kinds named by the contract. The
 * contract keeps schema 1.0 while the engine v0.2.3 adds two kinds
 * additively (chantier 53): published public keys ("public-key", from PEM
 * SPKI + OpenSSH .pub files) and SSH host keys as first-class endpoints
 * (they now carry SPKI fingerprints and can originate `serves` edges). */
export const ASSET_KINDS = [
  "certificate",
  "private-key",
  "public-key",
  "tls-endpoint",
  "ssh-host-key",
  "jwk",
  "jwt",
  "source",
] as const;

export type AssetKind = (typeof ASSET_KINDS)[number];

/** Kind aliases the engine v0.2.0 export emits where the contract names
 * "source" (it passes the raw inventory kind `source-reference` through).
 * Both spellings are accepted and normalized to the contract kind, so the
 * committed engine dataset and any contract-spelled variant both parse
 * without data loss. */
const ASSET_KIND_ALIASES: Partial<Record<string, AssetKind>> = {
  "source-reference": "source",
};

/** The five edge types of the contract. */
export const EDGE_TYPES = [
  "protects",
  "key_match",
  "issued_by",
  "serves",
  "uses_algorithm",
] as const;

export type EdgeType = (typeof EDGE_TYPES)[number];

export interface SystemNode {
  id: string;
  type: "system";
  label: string;
}

export interface AssetNode {
  id: string;
  type: AssetKind;
  label: string;
  /** lab:// location — the collector-facing identity of the asset. */
  location: string;
  algorithm: string | null;
  key_size: number | null;
}

export interface AlgorithmNode {
  id: string;
  type: "algorithm";
  label: string;
  family: string;
  key_size: number | null;
  quantum_vulnerable: boolean;
}

export type GraphNode = SystemNode | AssetNode | AlgorithmNode;

/** "from" depends on "to". */
export interface GraphEdge {
  from: string;
  to: string;
  type: EdgeType;
  /** Collector-derived justification, e.g. "asset-register" or "spki-sha256:ab12…". */
  evidence: string;
}

/** One system × quantum-vulnerable-algorithm reachable pair. */
export interface Chain {
  system: string;
  trigger: string;
  deadline: number | null;
  path: string[];
  score: number;
  reasons: string[];
  paths_count: number | null;
}

export interface DependencyGraph {
  schema: string;
  engine: string;
  generated_at: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  chains: Chain[];
}

/* ------------------------------------------------------------------ parsing */

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function asNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function isAssetKind(t: string): t is AssetKind {
  return (ASSET_KINDS as readonly string[]).includes(t);
}

function isEdgeType(t: string): t is EdgeType {
  return (EDGE_TYPES as readonly string[]).includes(t);
}

/**
 * Validate and normalize a raw graph document.
 *
 * Throws on structural violations of the frozen contract (wrong schema,
 * malformed nodes/edges, duplicate node ids, edge endpoints that reference
 * ids which do not exist at all). Unknown node types and unknown edge types
 * are dropped silently (forward compatibility); edges that only touch dropped
 * nodes are dropped with them; optional fields fall back to empty values.
 */
export function parseGraph(raw: unknown): DependencyGraph {
  if (!isObj(raw)) {
    throw new Error("dependency graph: not an object");
  }
  const schema = asString(raw.schema);
  if (schema !== GRAPH_SCHEMA) {
    throw new Error(`dependency graph: unexpected schema ${JSON.stringify(raw.schema ?? null)}`);
  }
  if (!Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) {
    throw new Error("dependency graph: nodes and edges must be arrays");
  }

  // Pass 1 — every entry must carry a usable identity; ids must be unique.
  const seen = new Set<string>();
  for (const entry of raw.nodes) {
    if (!isObj(entry)) {
      throw new Error("dependency graph: node entry is not an object");
    }
    const id = asString(entry.id);
    const type = asString(entry.type);
    if (id === null || type === null) {
      throw new Error("dependency graph: node without id or type");
    }
    if (seen.has(id)) {
      throw new Error(`dependency graph: duplicate node id ${id}`);
    }
    seen.add(id);
  }

  // Pass 2 — keep the known node types, normalized; remember dropped ids.
  const nodes: GraphNode[] = [];
  const dropped = new Set<string>();
  for (const entry of raw.nodes as Record<string, unknown>[]) {
    const id = entry.id as string;
    const type = entry.type as string;
    const label = asString(entry.label) ?? id;
    if (type === "system") {
      nodes.push({ id, type, label });
    } else if (type === "algorithm") {
      nodes.push({
        id,
        type,
        label,
        family: asString(entry.family) ?? "",
        key_size: asNumber(entry.key_size),
        quantum_vulnerable: entry.quantum_vulnerable === true,
      });
    } else {
      // contract kind, or a known alias of one (engine v0.2.0 passes the
      // inventory kind `source-reference` through where the contract names
      // "source") — anything else is a genuinely unknown node type
      const kind = isAssetKind(type) ? type : ASSET_KIND_ALIASES[type];
      if (kind) {
        nodes.push({
          id,
          type: kind,
          label,
          location: asString(entry.location) ?? "",
          algorithm: asString(entry.algorithm),
          key_size: asNumber(entry.key_size),
        });
      } else {
        dropped.add(id); // unknown node type — ignore gracefully
      }
    }
  }
  const keptIds = new Set(nodes.map((n) => n.id));

  // Edges — known types only; endpoints must exist somewhere in the document.
  const edges: GraphEdge[] = [];
  for (const entry of raw.edges) {
    if (!isObj(entry)) {
      throw new Error("dependency graph: edge entry is not an object");
    }
    const from = asString(entry.from);
    const to = asString(entry.to);
    const type = asString(entry.type);
    if (from === null || to === null || type === null) {
      throw new Error("dependency graph: edge without from, to or type");
    }
    if (!seen.has(from) || !seen.has(to)) {
      throw new Error(`dependency graph: edge ${from} → ${to} references a missing node`);
    }
    if (!isEdgeType(type)) continue; // unknown edge type — ignore gracefully
    if (!keptIds.has(from) || !keptIds.has(to)) continue; // touches a dropped node
    edges.push({ from, to, type, evidence: asString(entry.evidence) ?? "" });
  }

  // Chains — tolerant: keep well-formed entries, drop the rest.
  const chains: Chain[] = [];
  if (Array.isArray(raw.chains)) {
    for (const entry of raw.chains) {
      if (!isObj(entry)) continue;
      const system = asString(entry.system);
      const path = Array.isArray(entry.path)
        ? entry.path.every((p) => typeof p === "string")
          ? (entry.path as string[])
          : null
        : null;
      if (system === null || path === null || path.length === 0) continue;
      chains.push({
        system,
        trigger: asString(entry.trigger) ?? "",
        deadline: asNumber(entry.deadline),
        path,
        score: asNumber(entry.score) ?? 0,
        reasons: Array.isArray(entry.reasons)
          ? entry.reasons.filter((r): r is string => typeof r === "string")
          : [],
        paths_count: asNumber(entry.paths_count),
      });
    }
  }

  return {
    schema,
    engine: asString(raw.engine) ?? "",
    generated_at: asString(raw.generated_at) ?? "",
    nodes,
    edges,
    chains,
  };
}

/* -------------------------------------------------------------- pure views */

/** id → node lookup over the parsed graph. */
export function nodeMap(g: DependencyGraph): Map<string, GraphNode> {
  return new Map(g.nodes.map((n) => [n.id, n]));
}

export function systemNodes(g: DependencyGraph): SystemNode[] {
  return g.nodes.filter((n): n is SystemNode => n.type === "system");
}

export function algorithmNodes(g: DependencyGraph): AlgorithmNode[] {
  return g.nodes.filter((n): n is AlgorithmNode => n.type === "algorithm");
}

export function assetNodes(g: DependencyGraph): AssetNode[] {
  return g.nodes.filter((n): n is AssetNode => n.type !== "system" && n.type !== "algorithm");
}

/** Chains grouped per system. Groups ordered by worst chain score (desc),
 * then system id; chains within a group by score (desc), then path. */
export interface ChainGroup {
  systemId: string;
  systemLabel: string;
  chains: Chain[];
}

export function chainsBySystem(g: DependencyGraph): ChainGroup[] {
  const labels = new Map(systemNodes(g).map((n) => [n.id, n.label]));
  const groups = new Map<string, Chain[]>();
  for (const c of g.chains) {
    const list = groups.get(c.system);
    if (list) list.push(c);
    else groups.set(c.system, [c]);
  }
  const out: ChainGroup[] = [];
  for (const [systemId, chains] of groups) {
    chains.sort((a, b) => b.score - a.score || a.path.join(">").localeCompare(b.path.join(">")));
    out.push({
      systemId,
      systemLabel: labels.get(systemId) ?? systemId,
      chains,
    });
  }
  out.sort(
    (a, b) =>
      b.chains[0].score - a.chains[0].score || a.systemId.localeCompare(b.systemId)
  );
  return out;
}

/** Family of a chain's terminal algorithm node ("unknown" when unresolvable). */
export function chainFamily(c: Chain, lookup: Map<string, GraphNode>): string {
  for (let i = c.path.length - 1; i >= 0; i--) {
    const n = lookup.get(c.path[i]);
    if (n && n.type === "algorithm") return n.family || "unknown";
  }
  return "unknown";
}

/** Chains grouped by the terminal algorithm's family. Groups ordered by worst
 * chain score (desc), then family name. */
export interface FamilyGroup {
  family: string;
  chains: Chain[];
}

export function chainsByFamily(g: DependencyGraph): FamilyGroup[] {
  const lookup = nodeMap(g);
  const groups = new Map<string, Chain[]>();
  for (const c of g.chains) {
    const family = chainFamily(c, lookup);
    const list = groups.get(family);
    if (list) list.push(c);
    else groups.set(family, [c]);
  }
  const out: FamilyGroup[] = [...groups.entries()].map(([family, chains]) => {
    chains.sort((a, b) => b.score - a.score || a.path.join(">").localeCompare(b.path.join(">")));
    return { family, chains };
  });
  out.sort((a, b) => b.chains[0].score - a.chains[0].score || a.family.localeCompare(b.family));
  return out;
}

export interface GraphKpis {
  /** System nodes in the graph. */
  systemsTotal: number;
  /** Distinct systems that reach a quantum-vulnerable algorithm (chains). */
  systemsAffected: number;
  /** Deprecation chains in the dataset. */
  chainsTotal: number;
  /** System node id carrying the highest-scoring chain (null: no chains;
   *  ties broken by id, ascending). */
  worstSystem: string | null;
  /** Score of that system's worst chain (0 when there are no chains). */
  worstSystemScore: number;
  /** Distinct quantum-vulnerable algorithm families. */
  vulnerableAlgorithms: number;
}

export function graphKpis(g: DependencyGraph): GraphKpis {
  const systems = systemNodes(g);
  const affected = new Set(g.chains.map((c) => c.system));
  let worstSystem: string | null = null;
  let worstSystemScore = 0;
  for (const c of g.chains) {
    if (
      c.score > worstSystemScore ||
      (c.score === worstSystemScore && (worstSystem === null || c.system < worstSystem))
    ) {
      worstSystem = c.system;
      worstSystemScore = c.score;
    }
  }
  const vulnerableFamilies = new Set(
    algorithmNodes(g)
      .filter((n) => n.quantum_vulnerable)
      .map((n) => n.family)
  );
  return {
    systemsTotal: systems.length,
    systemsAffected: affected.size,
    chainsTotal: g.chains.length,
    worstSystem,
    worstSystemScore,
    vulnerableAlgorithms: vulnerableFamilies.size,
  };
}

/** Edge counts per contract type — all five keys, 0 when absent. */
export function edgesByType(g: DependencyGraph): Record<EdgeType, number> {
  const counts = Object.fromEntries(EDGE_TYPES.map((t) => [t, 0])) as Record<EdgeType, number>;
  for (const e of g.edges) counts[e.type] += 1;
  return counts;
}
