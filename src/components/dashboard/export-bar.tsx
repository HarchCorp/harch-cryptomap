"use client";

import { Download, FileJson, FileText, Network, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QueueItem, summarize } from "@/lib/risk";
import { renderMarkdown, cbom, graphDataset } from "@/lib/data";

/** Client-side export of the CURRENT (possibly re-tuned) state — what you
 * see is what downloads. Blob download, no server round-trip. */
function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportBar({
  queue,
  scope,
  engineVersion,
}: {
  queue: QueueItem[];
  scope: string;
  engineVersion: string;
}) {
  const summary = summarize(queue);
  const stamp = new Date().toISOString().slice(0, 10);

  const exportJson = () => {
    const doc = {
      generated_at: new Date().toISOString(),
      engine: engineVersion + " (application re-tune)",
      scope,
      summary: {
        total: summary.total,
        quantum_vulnerable: summary.quantumVulnerable,
        weak_keys: summary.weakKeys,
        already_pqc: summary.alreadyPqc,
      },
      priorities: queue.map((x) => ({
        rank: x.rank, score: x.score, deadline: x.deadline,
        asset: x.asset, ctx: x.ctx, reasons: x.reasons,
      })),
    };
    download(`harch-cryptomap-report-${stamp}.json`, JSON.stringify(doc, null, 1), "application/json");
  };

  const exportMarkdown = () => {
    download(`harch-cryptomap-report-${stamp}.md`, renderMarkdown(queue, { scope }), "text/markdown");
  };

  const exportCbom = () => {
    download(`harch-cryptomap-cbom-${stamp}.json`, JSON.stringify(cbom, null, 1), "application/json");
  };

  const exportGraph = () => {
    download(`harch-cryptomap-graph-${stamp}.json`, JSON.stringify(graphDataset, null, 1), "application/json");
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm" className="font-medium" onClick={exportJson}>
        <FileJson className="size-4" aria-hidden="true" /> Report JSON
      </Button>
      <Button size="sm" variant="outline" className="border-border" onClick={exportMarkdown}>
        <FileText className="size-4" aria-hidden="true" /> Report Markdown
      </Button>
      <Button size="sm" variant="outline" className="border-border" onClick={exportCbom}>
        <Package className="size-4" aria-hidden="true" /> CBOM
      </Button>
      <Button size="sm" variant="outline" className="border-border" onClick={exportGraph}>
        <Network className="size-4" aria-hidden="true" /> Graph JSON
      </Button>
      <p className="ml-auto hidden items-center gap-1.5 font-mono text-[11px] text-muted-foreground sm:flex">
        <Download className="size-3" aria-hidden="true" />
        exports the current state — tuning included
      </p>
    </div>
  );
}
