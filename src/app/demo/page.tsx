import type { Metadata } from "next";
import { DemoDashboard } from "@/components/dashboard/demo-dashboard";
import { StatusBadge } from "@/components/dashboard/status-badge";

export const metadata: Metadata = {
  title: "Lab demo",
  description:
    "The Harch CryptoMap dashboard over the engine-generated laboratory dataset: exposure KPIs, algorithm families, the justified migration queue, live context tuning, and board-readable exports.",
};

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <StatusBadge />
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        Laboratory demo — one estate, mapped.
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
        This is the product dashboard running over a dataset the engine
        generated end-to-end in the laboratory: fixtures, scan, risk
        prioritization, reports. The TypeScript engine embedded in this app is
        a parity-tested port of the Python engine — same input, same output.
      </p>
      <div className="mt-10">
        <DemoDashboard />
      </div>
    </div>
  );
}
