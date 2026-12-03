"use client";

import { AssetContext, CryptoAsset } from "@/lib/risk";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

/** The asset register — the "client-validated" dependency context each
 * mechanism is scored against: what it protects, how sensitive, for how
 * long, how hard to replace. */
export function DependencyTable({
  register,
  queue,
}: {
  register: Record<string, AssetContext>;
  queue: CryptoAsset[];
}) {
  const rows = Object.entries(register).map(([location, ctx]) => {
    const asset = queue.find((a) => a.location === location);
    return { location, ctx, algorithm: asset?.algorithm ?? "—" };
  });
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="bg-band/60">Location</TableHead>
            <TableHead className="bg-band/60">Algorithm</TableHead>
            <TableHead className="bg-band/60">Protects</TableHead>
            <TableHead className="bg-band/60 text-right">Sensitivity</TableHead>
            <TableHead className="bg-band/60 text-right">Horizon</TableHead>
            <TableHead className="bg-band/60 text-right">Complexity</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.location}>
              <TableCell className="font-mono text-xs text-muted-foreground">{r.location}</TableCell>
              <TableCell className="font-mono text-xs text-foreground">{r.algorithm}</TableCell>
              <TableCell className="text-xs text-foreground">{r.ctx.protects ?? "—"}</TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums text-foreground">
                {r.ctx.sensitivity ?? "—"} / 5
              </TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums text-foreground">
                {r.ctx.horizon ?? "—"}
              </TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums text-foreground">
                {r.ctx.complexity ?? "—"} / 3
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
