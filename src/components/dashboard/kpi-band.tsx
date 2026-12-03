"use client";

import { AlertTriangle, CheckCircle2, KeyRound, Layers } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ExposureSummary } from "@/lib/risk";

export function KpiBand({ summary }: { summary: ExposureSummary }) {
  const items = [
    {
      icon: Layers,
      label: "Assets inventoried",
      value: summary.total,
      note: "certificates, keys, endpoints, JOSE, source references",
      tone: "text-foreground",
    },
    {
      icon: AlertTriangle,
      label: "Quantum-vulnerable",
      value: summary.quantumVulnerable,
      note: "Shor-relevant public-key mechanisms — deprecated after 2030",
      tone: "text-primary",
      iconStroke: "text-primary",
    },
    {
      icon: KeyRound,
      label: "Undersized keys",
      value: summary.weakKeys,
      note: "below the accepted minimum for their algorithm",
      tone: "text-chart-5",
    },
    {
      icon: CheckCircle2,
      label: "Already post-quantum",
      value: summary.alreadyPqc,
      note: "ML-KEM / ML-DSA / SLH-DSA — no migration pressure",
      tone: "text-chart-4",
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
              <k.icon className={`size-4 ${k.tone}`} aria-hidden="true" strokeWidth={2.2} />
            </div>
            <p className={`mt-3 font-mono text-4xl font-bold tabular-nums ${k.tone}`}>
              {k.value}
            </p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{k.note}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
