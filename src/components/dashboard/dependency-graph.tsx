"use client";

import { Fragment, useMemo, useState } from "react";
import { AlertTriangle, Atom, ChevronRight, FlaskConical, Link2, Waypoints } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ASSET_KINDS,
  Chain,
  ChainGroup,
  EDGE_TYPES,
  EdgeType,
  GraphEdge,
  GraphNode,
  algorithmNodes,
  assetNodes,
  chainsBySystem,
  edgesByType,
  graphKpis,
  nodeMap,
  systemNodes,
} from "@/lib/graph";
import type { DependencyGraph as GraphData } from "@/lib/graph";
import { dependencyGraph } from "@/lib/data";

/**
 * The system-level dependency graph — the v0.2.0 view over the engine's
 * `harch-crypto-dependency-graph/1.0` export (data/lab/graph.json,
 * PROVISIONAL until engine integration, see data/lab/PROVENANCE.md).
 *
 * Three layers, hand-rolled SVG (no graph library): business systems →
 * cryptographic assets (grouped by kind) → algorithms. Edges are bezier
 * curves colored per contract type; quantum-vulnerable algorithm nodes
 * carry the acid accent. Chains re-use the priority-queue expandable-row
 * pattern. Everything is derived from the dataset — no hardcoded counts.
 */

/* ------------------------------------------------------------- diagram spec */

const COL_W = 230; // node rect width
const GUTTER = 88; // space between columns (edge channel)
const PAD_X = 16;
const PAD_TOP = 34; // column headers
const PAD_BOTTOM = 16;
const ROW_H = 34; // vertical pitch per node row
const NODE_H = 24; // node rect height
const GROUP_H = 22; // asset-kind group header row
const BULGE = 40; // intra-column edge side-channel depth
const MAX_CHARS = 30; // label truncation at 11px Space Mono inside COL_W

const GRAPH_WIDTH = PAD_X * 2 + COL_W * 3 + GUTTER * 2;

/** Edge colors — distinguishable on ink; dash patterns separate the two
 * warm neutrals. Counts as legend; acid stays reserved for the
 * quantum-vulnerable node highlight. */
const EDGE_STYLE: Record<EdgeType, { color: string; width: number; dash?: string }> = {
  protects: { color: "#d8d2c4", width: 1.7 }, // ivory
  key_match: { color: "#71865d", width: 1.7 }, // sage
  issued_by: { color: "#a29a7f", width: 1.5, dash: "5 4" }, // sand, dashed
  serves: { color: "#5fa877", width: 1.5, dash: "1.5 3.5" }, // green, dotted
  uses_algorithm: { color: "#8a8478", width: 1.5 }, // stone
};

/** Inter-column edges first, intra-column bulges on top. */
const EDGE_RENDER_ORDER: EdgeType[] = ["protects", "uses_algorithm", "issued_by", "serves", "key_match"];

const KIND_LABEL: Record<string, string> = {
  certificate: "certificates",
  "private-key": "private keys",
  "public-key": "public keys",
  "tls-endpoint": "tls endpoints",
  "ssh-host-key": "ssh host keys",
  jwk: "jwk",
  jwt: "jwt",
  source: "source references",
};

function truncateLabel(label: string, max = MAX_CHARS): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

function scoreTone(s: number): string {
  if (s === 0) return "border-chart-4/40 bg-chart-4/10 text-chart-4";
  if (s >= 100) return "border-primary/40 bg-primary/10 text-primary";
  if (s >= 60) return "border-foreground/40 bg-foreground/15 text-foreground";
  return "border-border bg-band text-muted-foreground";
}

function abbreviateLocation(n: GraphNode): string {
  if (n.type === "system" || n.type === "algorithm") return n.label;
  return n.location ? n.location.split("/").pop() || n.label : n.label;
}

function nodeTitle(n: GraphNode, chains: number): string {
  if (n.type === "system") {
    return chains > 0
      ? `${n.label} — business system · ${chains} deprecation chain${chains > 1 ? "s" : ""}`
      : `${n.label} — business system · no quantum-deprecation chain`;
  }
  if (n.type === "algorithm") {
    return n.quantum_vulnerable
      ? `${n.label} — ${n.family} family · quantum-vulnerable (Shor) — deprecated after 2030, disallowed after 2035 (NIST IR 8547)`
      : `${n.label} — ${n.family} family · not quantum-vulnerable`;
  }
  const bits = n.key_size ? ` · ${n.key_size} bits` : "";
  return `${n.label} — ${n.type} · ${n.algorithm ?? "unknown algorithm"}${bits}${n.location ? ` · ${n.location}` : ""}`;
}

interface Placed {
  node: GraphNode;
  x: number;
  y: number;
  col: 0 | 1 | 2;
}

/** Deterministic 3-column layout: systems (impact order), assets (grouped by
 * kind), algorithms (quantum-vulnerable first). Pure derivation from data. */
function useDiagram(g: GraphData) {
  return useMemo(() => {
    const groups = chainsBySystem(g);
    const chainsPerSystem = new Map(groups.map((gr) => [gr.systemId, gr.chains.length]));
    const impactOrder = new Map(groups.map((gr, i) => [gr.systemId, i]));

    const systems = systemNodes(g)
      .map((n) => ({ n, impact: impactOrder.get(n.id) ?? Number.MAX_SAFE_INTEGER }))
      .sort((a, b) => a.impact - b.impact || a.n.label.localeCompare(b.n.label))
      .map((s) => s.n);

    const assets = assetNodes(g);
    const kindRank = (k: string) => {
      const i = (ASSET_KINDS as readonly string[]).indexOf(k);
      return i === -1 ? ASSET_KINDS.length : i;
    };
    const kinds = [...new Set(assets.map((a) => a.type))].sort(
      (a, b) => kindRank(a) - kindRank(b) || a.localeCompare(b)
    );

    const algos = algorithmNodes(g).sort(
      (a, b) =>
        Number(b.quantum_vulnerable) - Number(a.quantum_vulnerable) ||
        a.family.localeCompare(b.family) ||
        (a.key_size ?? Infinity) - (b.key_size ?? Infinity) ||
        a.label.localeCompare(b.label)
    );

    const colX = [PAD_X, PAD_X + COL_W + GUTTER, PAD_X + 2 * (COL_W + GUTTER)] as const;
    const placed = new Map<string, Placed>();
    const place = (node: GraphNode, col: 0 | 1 | 2, y: number) =>
      placed.set(node.id, { node, x: colX[col], y, col });

    systems.forEach((n, i) => place(n, 0, PAD_TOP + i * ROW_H));

    const assetGroups: { kind: string; count: number; y: number }[] = [];
    let y = PAD_TOP;
    for (const kind of kinds) {
      const inKind = assets
        .filter((a) => a.type === kind)
        .sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
      assetGroups.push({ kind, count: inKind.length, y });
      y += GROUP_H;
      for (const n of inKind) {
        place(n, 1, y);
        y += ROW_H;
      }
    }

    algos.forEach((n, i) => place(n, 2, PAD_TOP + i * ROW_H));

    const contentHeight = Math.max(
      systems.length * ROW_H,
      y - PAD_TOP,
      algos.length * ROW_H
    );
    return {
      placed,
      systems,
      assets,
      algos,
      assetGroups,
      chainsPerSystem,
      height: PAD_TOP + contentHeight + PAD_BOTTOM,
      width: GRAPH_WIDTH,
    };
  }, [g]);
}

function edgePath(from: Placed, to: Placed): string {
  const y1 = from.y + NODE_H / 2;
  const y2 = to.y + NODE_H / 2;
  if (from.col === to.col) {
    // intra-column (key_match, issued_by, serves): bulge into the right channel
    const xr = from.x + COL_W;
    return `M ${xr} ${y1} C ${xr + BULGE} ${y1}, ${xr + BULGE} ${y2}, ${xr} ${y2}`;
  }
  const x1 = from.x + COL_W;
  const x2 = to.x;
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

/* --------------------------------------------------------------- component */

export function DependencyGraph() {
  const g = dependencyGraph;
  return (
    <div className="space-y-6">
      <GraphKpiBand g={g} />
      <GraphDiagram g={g} />
      <ChainsList g={g} />
    </div>
  );
}

/* ------------------------------------------------------------------ KPI row */

function GraphKpiBand({ g }: { g: GraphData }) {
  const kpis = graphKpis(g);
  const families = [...new Set(algorithmNodes(g).filter((n) => n.quantum_vulnerable).map((n) => n.family))].sort();
  const lookup = nodeMap(g);
  const worstLabel = kpis.worstSystem
    ? lookup.get(kpis.worstSystem)?.label ?? kpis.worstSystem
    : null;

  const items = [
    {
      icon: Waypoints,
      label: "Systems affected",
      value: (
        <>
          {kpis.systemsAffected}
          <span className="text-lg font-bold text-muted-foreground"> / {kpis.systemsTotal}</span>
        </>
      ),
      note: "mapped business systems that reach a quantum-vulnerable algorithm",
      tone: "text-primary",
    },
    {
      icon: Link2,
      label: "Deprecation chains",
      value: kpis.chainsTotal,
      note: "system × quantum-vulnerable mechanism pairs — the business impact of the 2030 deprecation",
      tone: "text-foreground",
    },
    {
      icon: AlertTriangle,
      label: "Most-exposed system",
      value: kpis.worstSystemScore,
      note: worstLabel ? `${worstLabel} — its worst chain` : "no deprecation chain in this dataset",
      tone: kpis.worstSystemScore >= 100 ? "text-primary" : "text-foreground",
      iconStroke: "text-primary",
    },
    {
      icon: Atom,
      label: "Vulnerable families",
      value: kpis.vulnerableAlgorithms,
      note: families.length
        ? `${families.join(", ")} — quantum-vulnerable families present`
        : "no quantum-vulnerable algorithm family",
      tone: "text-primary",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((k) => (
        <Card key={k.label} className="hairline border-border bg-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                {k.label}
              </p>
              <k.icon className={`size-4 ${k.iconStroke ?? k.tone}`} aria-hidden="true" strokeWidth={2.2} />
            </div>
            <p className={`mt-3 font-mono text-4xl font-bold tabular-nums ${k.tone}`}>{k.value}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{k.note}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------- map */

function GraphDiagram({ g }: { g: GraphData }) {
  const layout = useDiagram(g);
  const counts = edgesByType(g);
  const provisional = g.edges.some((e) => e.evidence.startsWith("provisional:"));

  const edges = useMemo(() => {
    const rank = (t: EdgeType) => EDGE_RENDER_ORDER.indexOf(t);
    return [...g.edges].sort((a, b) => rank(a.type) - rank(b.type));
  }, [g]);

  const headers = [
    { label: "SYSTEMS", count: layout.systems.length },
    { label: "CRYPTOGRAPHIC ASSETS", count: layout.assets.length },
    { label: "ALGORITHMS", count: layout.algos.length },
  ];

  if (g.nodes.length === 0) {
    return (
      <Card className="hairline border-border bg-card">
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">
            The dependency graph is empty in this dataset — no nodes were emitted.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hairline border-border bg-card">
      <CardContent className="p-4 sm:p-6">
        <h3 className="text-sm font-semibold tracking-tight text-foreground">
          System → asset → algorithm
        </h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Three layers over the laboratory demo dataset. Direction reads
          &ldquo;depends on&rdquo;; quantum-vulnerable algorithms carry the
          acid accent.
        </p>

        {/* wide diagram: scroll, never break the 390px layout */}
        <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-background/40">
          <div className="min-w-[880px] p-3">
            <svg
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              width="100%"
              role="img"
              aria-label={`Dependency graph: ${layout.systems.length} systems, ${layout.assets.length} cryptographic assets, ${layout.algos.length} algorithms, ${g.edges.length} edges. Quantum-vulnerable algorithm nodes are highlighted.`}
            >
              <style>{`.dg-edge{transition:stroke-opacity .15s ease, stroke-width .15s ease}.dg-edge:hover{stroke-opacity:1;stroke-width:2.2px;cursor:help}.dg-node rect{transition:stroke .15s ease}.dg-node:hover rect{stroke:var(--muted-foreground)}`}</style>
              <defs>
                {EDGE_TYPES.map((t) => (
                  <marker
                    key={t}
                    id={`dg-arrow-${t}`}
                    viewBox="0 0 10 10"
                    markerWidth={9}
                    markerHeight={9}
                    refX={8.5}
                    refY={5}
                    orient="auto"
                    markerUnits="userSpaceOnUse"
                  >
                    <path d="M0,1.4 L9,5 L0,8.6 Z" fill={EDGE_STYLE[t].color} />
                  </marker>
                ))}
              </defs>

              {/* column headers */}
              {headers.map((h, i) => (
                <text
                  key={h.label}
                  x={PAD_X + i * (COL_W + GUTTER)}
                  y={18}
                  className="font-mono"
                  fontSize={10}
                  fontWeight={700}
                  letterSpacing={1.5}
                  fill="var(--muted-foreground)"
                >
                  {h.label} · {h.count}
                </text>
              ))}

              {/* asset-kind group headers */}
              {layout.assetGroups.map((grp) => (
                <text
                  key={grp.kind}
                  x={PAD_X + COL_W + GUTTER}
                  y={grp.y + 13}
                  className="font-mono"
                  fontSize={9.5}
                  letterSpacing={1.2}
                  fill="var(--muted-foreground)"
                >
                  {(KIND_LABEL[grp.kind] ?? grp.kind).toUpperCase()} · {grp.count}
                </text>
              ))}

              {/* edges (under the nodes) */}
              {edges.map((e, i) => {
                const from = layout.placed.get(e.from);
                const to = layout.placed.get(e.to);
                if (!from || !to) return null; // graceful: edge not rendered
                const s = EDGE_STYLE[e.type];
                return (
                  <path
                    key={`${e.from}>${e.to}>${e.type}>${i}`}
                    className="dg-edge"
                    d={edgePath(from, to)}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.width}
                    strokeOpacity={0.8}
                    strokeDasharray={s.dash}
                    strokeLinecap="round"
                    markerEnd={`url(#dg-arrow-${e.type})`}
                  >
                    <title>{`${from.node.label} —[${e.type}]→ ${to.node.label} · evidence: ${e.evidence || "none"}`}</title>
                  </path>
                );
              })}

              {/* nodes */}
              {[...layout.placed.values()].map((p) => {
                const n = p.node;
                const qv = n.type === "algorithm" && n.quantum_vulnerable;
                const fill =
                  n.type === "system" ? "var(--band-2)" : qv ? "rgba(252,255,85,0.07)" : "var(--band)";
                const stroke = qv ? "var(--primary)" : "var(--border)";
                const text = qv
                  ? "var(--primary)"
                  : n.type === "algorithm"
                    ? "var(--muted-foreground)"
                    : "var(--foreground)";
                return (
                  <g key={n.id} className="dg-node">
                    <title>{nodeTitle(n, layout.chainsPerSystem.get(n.id) ?? 0)}</title>
                    <rect
                      x={p.x}
                      y={p.y}
                      width={COL_W}
                      height={NODE_H}
                      rx={5}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={qv ? 1.4 : 1}
                    />
                    <text
                      x={p.x + 10}
                      y={p.y + NODE_H / 2 + 3.8}
                      className="font-mono"
                      fontSize={11}
                      fontWeight={n.type === "system" ? 700 : 400}
                      fill={text}
                    >
                      {truncateLabel(n.label)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* legend — wraps on mobile */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          {EDGE_TYPES.map((t) => {
            const s = EDGE_STYLE[t];
            const n = counts[t];
            return (
              <span
                key={t}
                className={`inline-flex items-center gap-2 ${n === 0 ? "opacity-40" : ""}`}
                title={n === 0 ? `${t} — none in the current dataset` : `${t} — ${n} edge${n > 1 ? "s" : ""} in the current dataset`}
              >
                <svg width="20" height="8" aria-hidden="true" className="shrink-0">
                  <line
                    x1="1"
                    y1="4"
                    x2="19"
                    y2="4"
                    stroke={s.color}
                    strokeWidth={s.width * 1.5}
                    strokeDasharray={s.dash}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {t} <span className="tabular-nums font-bold text-foreground">{n}</span>
                </span>
              </span>
            );
          })}
          <span className="inline-flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: "var(--primary)" }} aria-hidden="true" />
            <span className="font-mono text-[11px] text-muted-foreground">quantum-vulnerable algorithm</span>
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] leading-5 text-muted-foreground">
          <span>
            graph source <span className="font-bold text-foreground">{g.engine || "—"}</span> · generated{" "}
            <span className="font-bold text-foreground">{g.generated_at.slice(0, 10) || "—"}</span>
          </span>
          <span>every edge is evidence-based — hover a node or an edge for its detail</span>
        </div>

        {provisional && (
          <p className="mt-3 flex items-start gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 font-mono text-[11px] leading-5 text-muted-foreground">
            <FlaskConical className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            provisional graph — derived offline from the committed dataset;
            key matches follow the lab file-naming convention. Issuer and
            serving edges need live collector evidence and appear once the
            engine exports the graph itself.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/* ----------------------------------------------------------------- chains */

function ChainsList({ g }: { g: GraphData }) {
  const groups = chainsBySystem(g);
  const [expanded, setExpanded] = useState<string | null>(null);

  if (groups.length === 0) {
    return (
      <div>
        <h3 className="text-sm font-semibold tracking-tight text-foreground">
          Deprecation chains
        </h3>
        <p className="mt-3 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          No quantum-deprecation chain in this dataset — no system reaches a
          quantum-vulnerable algorithm.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-sm font-semibold tracking-tight text-foreground">
        Deprecation chains
      </h3>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        One chain per system × quantum-vulnerable mechanism. Click a row for
        the full path, the evidence behind each edge, and the reasons —
        score and reasons come from the risk engine&apos;s result for the
        terminal asset.
      </p>
      <div className="mt-4 space-y-4">
        {groups.map((group) => (
          <SystemChainGroup
            key={group.systemId}
            group={group}
            g={g}
            expanded={expanded}
            onToggle={(key) => setExpanded(expanded === key ? null : key)}
          />
        ))}
      </div>
    </div>
  );
}

function SystemChainGroup({
  group,
  g,
  expanded,
  onToggle,
}: {
  group: ChainGroup;
  g: GraphData;
  expanded: string | null;
  onToggle: (key: string) => void;
}) {
  const worst = group.chains[0];
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border bg-band/60 px-4 py-2.5">
        <p className="text-sm font-medium text-foreground">{group.systemLabel}</p>
        <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {group.chains.length} chain{group.chains.length > 1 ? "s" : ""} · worst {worst.score}
        </p>
      </div>
      <div className="divide-y divide-border">
        {group.chains.map((chain) => {
          const key = `${chain.system}|${chain.path.join(">")}`;
          const isOpen = expanded === key;
          return (
            <Fragment key={key}>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/60"
                onClick={() => onToggle(key)}
                aria-expanded={isOpen}
              >
                <ChevronRight
                  className={`size-3.5 shrink-0 transition-all ${
                    isOpen ? "rotate-90 text-primary" : "text-muted-foreground"
                  }`}
                  aria-hidden="true"
                />
                <ChainBreadcrumb g={g} chain={chain} />
                <span
                  className={`inline-flex min-w-10 shrink-0 justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums ${scoreTone(chain.score)}`}
                >
                  {chain.score}
                </span>
                <Badge
                  variant="outline"
                  className="shrink-0 border-border font-mono text-xs tabular-nums text-muted-foreground"
                >
                  {chain.deadline ?? "—"}
                </Badge>
              </button>
              {isOpen && <ChainDetail g={g} chain={chain} />}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

/** Collapsed breadcrumb: system → asset → algorithm, abbreviated. */
function ChainBreadcrumb({ g, chain }: { g: GraphData; chain: Chain }) {
  const lookup = nodeMap(g);
  const parts = chain.path.map((id) => {
    const n = lookup.get(id);
    return n ? abbreviateLocation(n) : id;
  });
  return (
    <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="text-muted-foreground"> → </span>}
          {p}
        </Fragment>
      ))}
    </span>
  );
}

/** Expanded: full path with node labels + per-edge evidence, reasons, meta. */
function ChainDetail({ g, chain }: { g: GraphData; chain: Chain }) {
  const lookup = nodeMap(g);
  // Edges grouped per node pair, ordered by type — the chain path carries
  // node ids only, so a step's edges are resolved by pair. Keying by the
  // pair alone would collide when two edge types share a pair (e.g.
  // `protects` + `uses_algorithm` on the same system→asset), silently
  // dropping evidence; every edge of the pair is rendered (roadmap rank 8
  // / finding 3: identity is from>to>type).
  const edgesByPair = useMemo(
    () => {
      const m = new Map<string, GraphEdge[]>();
      for (const e of g.edges) {
        const k = `${e.from}>${e.to}`;
        const list = m.get(k) ?? [];
        list.push(e);
        m.set(k, list);
      }
      for (const list of m.values()) {
        list.sort((a, b) => (a.type < b.type ? -1 : a.type > b.type ? 1 : 0));
      }
      return m;
    },
    [g]
  );

  const steps = chain.path.map((id, i) => {
    const node = lookup.get(id);
    const pairEdges: GraphEdge[] =
      i < chain.path.length - 1
        ? edgesByPair.get(`${id}>${chain.path[i + 1]}`) ?? []
        : [];
    return { node, id, pairEdges };
  });

  return (
    <div className="bg-band/30 px-4 py-4">
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <p className="eyebrow">Dependency path</p>
          <ol className="mt-3">
            {steps.map((s, i) => (
              <li key={`${s.id}>${i}`}>
                <div className="flex items-baseline gap-2.5">
                  <span className="w-[4.5rem] shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    {s.node
                      ? s.node.type === "system"
                        ? "system"
                        : s.node.type === "algorithm"
                          ? "algorithm"
                          : s.node.type
                      : "node"}
                  </span>
                  <span className="min-w-0 text-xs leading-5 text-foreground">
                    {s.node?.label ?? s.id}
                    {s.node && s.node.type !== "system" && s.node.type !== "algorithm" && s.node.location && (
                      <span className="block font-mono text-[10px] text-muted-foreground">
                        {s.node.location}
                      </span>
                    )}
                  </span>
                </div>
                {s.pairEdges.map((e) => (
                  <div key={`${e.from}>${e.to}>${e.type}`}
                       className="ml-3 flex flex-wrap items-baseline gap-x-2 border-l border-border py-1 pl-3">
                    <span className="font-mono text-[11px] text-primary">↳ {e.type}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      evidence: {e.evidence || "—"}
                    </span>
                  </div>
                ))}
              </li>
            ))}
          </ol>
          {chain.paths_count != null && chain.paths_count > 1 && (
            <p className="mt-3 font-mono text-[11px] leading-5 text-muted-foreground">
              {chain.paths_count} dependency paths connect this system to the
              algorithm — the shortest is shown.
            </p>
          )}
        </div>
        <div>
          <p className="eyebrow">Why this score</p>
          <ul className="mt-3 space-y-1.5">
            {chain.reasons.length > 0 ? (
              chain.reasons.map((r, i) => (
                <li key={i} className="flex gap-2 text-xs leading-5 text-foreground">
                  <span className="text-primary" aria-hidden="true">—</span> {r}
                </li>
              ))
            ) : (
              <li className="text-xs text-muted-foreground">no reasons recorded</li>
            )}
          </ul>
          <p className="mt-4 font-mono text-[11px] leading-5 text-muted-foreground">
            trigger <span className="text-foreground">{chain.trigger || "—"}</span> · deadline{" "}
            <span className="text-foreground">{chain.deadline ?? "—"}</span> (NIST IR 8547
            timeline) · score from the risk engine&apos;s result for the
            terminal asset
          </p>
        </div>
      </div>
    </div>
  );
}
