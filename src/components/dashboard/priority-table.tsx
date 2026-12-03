"use client";

import { Fragment, useMemo, useState } from "react";
import { ArrowUpDown, ChevronRight } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { QueueItem } from "@/lib/risk";

type SortKey = "rank" | "score" | "algorithm" | "deadline";

function scoreTone(s: number): string {
  if (s === 0) return "border-chart-4/40 bg-chart-4/10 text-chart-4";
  if (s >= 100) return "border-primary/40 bg-primary/10 text-primary";
  if (s >= 60) return "border-foreground/40 bg-foreground/15 text-foreground";
  return "border-border bg-band text-muted-foreground";
}

export function PriorityTable({ queue }: { queue: QueueItem[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortAsc, setSortAsc] = useState(true);
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const kinds = useMemo(
    () => ["all", ...new Set(queue.map((x) => x.asset.kind))],
    [queue]
  );

  const rows = useMemo(() => {
    let r = [...queue];
    if (kindFilter !== "all") r = r.filter((x) => x.asset.kind === kindFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      r = r.filter(
        (x) =>
          x.asset.location.toLowerCase().includes(q) ||
          (x.asset.algorithm ?? "").toLowerCase().includes(q) ||
          x.asset.kind.toLowerCase().includes(q)
      );
    }
    const dir = sortAsc ? 1 : -1;
    r.sort((a, b) => {
      switch (sortKey) {
        case "score":
          return (a.score - b.score) * dir;
        case "algorithm":
          return String(a.asset.algorithm ?? "").localeCompare(String(b.asset.algorithm ?? "")) * dir;
        case "deadline":
          return ((a.deadline ?? 9999) - (b.deadline ?? 9999)) * dir;
        default:
          return (a.rank - b.rank) * dir;
      }
    });
    return r;
  }, [queue, kindFilter, query, sortKey, sortAsc]);

  const toggleSort = (k: SortKey) => {
    if (k === sortKey) setSortAsc(!sortAsc);
    else {
      setSortKey(k);
      setSortAsc(k === "rank");
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by location, algorithm, kind…"
          className="h-9 max-w-xs bg-input/40 font-mono text-xs"
          aria-label="Filter assets"
        />
        <Select value={kindFilter} onValueChange={setKindFilter}>
          <SelectTrigger className="h-9 w-44 bg-input/40 font-mono text-xs" aria-label="Filter by kind">
            <SelectValue placeholder="Kind" />
          </SelectTrigger>
          <SelectContent>
            {kinds.map((k) => (
              <SelectItem key={k} value={k} className="font-mono text-xs">
                {k === "all" ? "all kinds" : k}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="ml-auto font-mono text-xs text-muted-foreground sm:ml-0 sm:mt-0">
          {rows.length} / {queue.length} items
        </p>
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 bg-band/60" />
              <TableHead className="bg-band/60">
                <button
                  className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
                  onClick={() => toggleSort("rank")}
                >
                  # <ArrowUpDown className="size-3" aria-hidden="true" />
                </button>
              </TableHead>
              <TableHead className="bg-band/60">
                <button
                  className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
                  onClick={() => toggleSort("score")}
                >
                  Score <ArrowUpDown className="size-3" aria-hidden="true" />
                </button>
              </TableHead>
              <TableHead className="bg-band/60">
                <button
                  className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
                  onClick={() => toggleSort("algorithm")}
                >
                  Algorithm <ArrowUpDown className="size-3" aria-hidden="true" />
                </button>
              </TableHead>
              <TableHead className="hidden bg-band/60 md:table-cell">Kind</TableHead>
              <TableHead className="bg-band/60">Location</TableHead>
              <TableHead className="hidden bg-band/60 sm:table-cell">
                <button
                  className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
                  onClick={() => toggleSort("deadline")}
                >
                  Deadline <ArrowUpDown className="size-3" aria-hidden="true" />
                </button>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((x) => {
              const key = x.asset.location;
              const isOpen = expanded === key;
              return (
                <Fragment key={key}>
                  <TableRow
                    className="cursor-pointer transition-colors hover:bg-accent/60"
                    onClick={() => setExpanded(isOpen ? null : key)}
                    aria-expanded={isOpen}
                  >
                    <TableCell className="w-10">
                      <ChevronRight
                        className={`size-3.5 transition-all ${
                          isOpen
                            ? "rotate-90 text-primary"
                            : "text-muted-foreground group-hover:text-foreground"
                        }`}
                        aria-hidden="true"
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                      {x.rank}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex min-w-10 justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums ${scoreTone(x.score)}`}
                      >
                        {x.score}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-foreground">
                      {x.asset.algorithm ?? x.asset.error ?? "?"}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                      {x.asset.kind}
                    </TableCell>
                    <TableCell className="max-w-56 truncate font-mono text-xs text-muted-foreground md:max-w-none">
                      {x.asset.location}
                    </TableCell>
                    <TableCell className="hidden font-mono text-xs tabular-nums text-muted-foreground sm:table-cell">
                      {x.deadline ?? "—"}
                    </TableCell>
                  </TableRow>
                  {isOpen && (
                    <TableRow className="bg-band/30 hover:bg-band/30">
                      <TableCell colSpan={7} className="px-6 py-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <p className="eyebrow">Why this score</p>
                            <ul className="mt-2 space-y-1.5">
                              {x.reasons.map((r, i) => (
                                <li key={i} className="flex gap-2 text-xs leading-5 text-foreground">
                                  <span className="text-primary" aria-hidden="true">—</span> {r}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="eyebrow">Context (asset register)</p>
                            <dl className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                              <div className="flex gap-2">
                                <dt className="w-24 shrink-0 font-mono">protects</dt>
                                <dd className="text-foreground">{x.ctx.protects ?? "—"}</dd>
                              </div>
                              <div className="flex gap-2">
                                <dt className="w-24 shrink-0 font-mono">sensitivity</dt>
                                <dd className="text-foreground">{x.ctx.sensitivity ?? "—"} / 5</dd>
                              </div>
                              <div className="flex gap-2">
                                <dt className="w-24 shrink-0 font-mono">horizon</dt>
                                <dd className="text-foreground">{x.ctx.horizon ?? "—"}</dd>
                              </div>
                              <div className="flex gap-2">
                                <dt className="w-24 shrink-0 font-mono">complexity</dt>
                                <dd className="text-foreground">{x.ctx.complexity ?? "—"} / 3</dd>
                              </div>
                              {x.asset.key_size != null && (
                                <div className="flex gap-2">
                                  <dt className="w-24 shrink-0 font-mono">key size</dt>
                                  <dd className="text-foreground">{x.asset.key_size} bits</dd>
                                </div>
                              )}
                              {x.asset.signature && (
                                <div className="flex gap-2">
                                  <dt className="w-24 shrink-0 font-mono">signature</dt>
                                  <dd className="font-mono text-foreground">{x.asset.signature}</dd>
                                </div>
                              )}
                              {x.asset.protocol && (
                                <div className="flex gap-2">
                                  <dt className="w-24 shrink-0 font-mono">protocol</dt>
                                  <dd className="font-mono text-foreground">{x.asset.protocol}</dd>
                                </div>
                              )}
                            </dl>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] leading-5 text-muted-foreground">
        <span>
          score tiers (engine points, unbounded):{" "}
          <span className="font-bold text-primary">≥100 urgent</span> ·{" "}
          <span className="font-bold text-foreground">60–99 high</span> ·{" "}
          <span>&lt;60 scheduled</span> ·{" "}
          <span className="font-bold text-chart-4">0 no pressure</span>
        </span>
        <span>fixed weights, pure function — same input, same output. Click a row to expand its full justification.</span>
      </div>
    </div>
  );
}
