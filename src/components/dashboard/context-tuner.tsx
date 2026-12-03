"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { AssetContext, QueueItem, prioritize, score } from "@/lib/risk";

/**
 * Context tuner — the interactive piece of the lab demo.
 *
 * The asset register (what each mechanism protects, how sensitive, for how
 * long, how hard to replace) is the client-validated input of the risk
 * engine. Adjust it here and watch the score and rank recompute live — the
 * same deterministic engine, ported to TypeScript, parity-tested against the
 * Python output.
 */
export function ContextTuner({
  queue,
  register,
  tuned,
  onTune,
  onReset,
}: {
  queue: QueueItem[];
  register: Record<string, AssetContext>;
  tuned: Record<string, AssetContext>;
  onTune: (location: string, ctx: AssetContext) => void;
  onReset: () => void;
}) {
  const options = useMemo(
    () => queue.filter((x) => Object.keys(register).includes(x.asset.location)),
    [queue, register]
  );
  const [selected, setSelected] = useState<string>(options[0]?.asset.location ?? "");
  const [lastTouched, setLastTouched] = useState(false);

  const baseCtx: AssetContext = register[selected] ?? {};
  const ctx: AssetContext = { ...baseCtx, ...tuned[selected] };
  const asset = queue.find((x) => x.asset.location === selected)?.asset;
  const baseScore = asset ? score(asset, baseCtx).score : 0;
  const newScore = asset ? score(asset, ctx).score : 0;

  // where would it rank with the tuned context, everything else at baseline?
  const merged = { ...register, ...(selected ? { [selected]: ctx } : {}) };
  const reQueued = prioritize(
    queue.map((x) => x.asset),
    merged
  );
  const newRank = reQueued.findIndex((x) => x.asset.location === selected) + 1;
  const baseRank = queue.find((x) => x.asset.location === selected)?.rank ?? 0;

  const isTuned = Object.keys(tuned).length > 0 && lastTouched;

  return (
    <div className="grid items-center gap-6 lg:grid-cols-[2fr_3fr]">
      <div className="lg:py-2">
        <p className="eyebrow">Tune the context</p>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          The register — what each mechanism protects, for how long, how hard
          to replace — is validated with the client. Adjust it and the
          priorities recompute live: same engine, fixed weights, deterministic.
        </p>
        <div className="mt-4">
          <Select value={selected} onValueChange={(v) => { setSelected(v); setLastTouched(false); }}>
            <SelectTrigger className="bg-input/40 font-mono text-xs" aria-label="Select an asset">
              <SelectValue placeholder="Select an asset" />
            </SelectTrigger>
            <SelectContent>
              {options.map((x) => (
                <SelectItem key={x.asset.location} value={x.asset.location} className="font-mono text-xs">
                  {x.asset.algorithm} · {x.asset.location.replace("lab://", "")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* how the levers move the score — fills the left column with meaning */}
        <ul className="mt-6 space-y-3 border-t border-border pt-5">
          <li className="flex gap-3 text-xs leading-5 text-muted-foreground">
            <span className="font-mono font-bold text-primary">S</span>
            <span>Sensitivity — 6 points per tier. What the mechanism protects: from public telemetry (1) to cardholder and health data (5).</span>
          </li>
          <li className="flex gap-3 text-xs leading-5 text-muted-foreground">
            <span className="font-mono font-bold text-primary">H</span>
            <span>Horizon — the year the protected data may become public. Crossing 2030 adds the harvest-now-decrypt-later weight (+15, +5 more past 2035).</span>
          </li>
          <li className="flex gap-3 text-xs leading-5 text-muted-foreground">
            <span className="font-mono font-bold text-primary">C</span>
            <span>Complexity — 4 points per tier. How hard the replacement is: embedded HSMs and vendor locks start earlier.</span>
          </li>
        </ul>

        {isTuned && (
          <Button
            variant="outline"
            size="sm"
            className="mt-5 border-border font-mono text-xs"
            onClick={() => { onReset(); setLastTouched(false); }}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" /> Reset all tuning
          </Button>
        )}
      </div>

      <div className="rounded-lg border border-border bg-band/40 p-5">
        {asset ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-xs text-muted-foreground">{selected}</p>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-muted-foreground">score</span>
                <span className={`font-bold tabular-nums ${newScore > baseScore ? "text-primary" : newScore < baseScore ? "text-chart-4" : "text-foreground"}`}>
                  {baseScore} → {newScore}
                </span>
                <span className="text-muted-foreground">rank</span>
                <span className="font-bold tabular-nums text-foreground">
                  {baseRank} → {newRank}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-6">
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="tune-sensitivity" className="font-mono text-xs uppercase tracking-wider text-foreground">
                    Data sensitivity
                  </label>
                  <span className="font-mono text-xs tabular-nums text-primary">{ctx.sensitivity ?? 3} / 5</span>
                </div>
                <Slider
                  id="tune-sensitivity"
                  min={1} max={5} step={1}
                  value={[ctx.sensitivity ?? 3]}
                  onValueChange={([v]) => { onTune(selected, { ...ctx, sensitivity: v }); setLastTouched(true); }}
                  className="mt-2"
                  aria-label="Data sensitivity, 1 to 5"
                />
              </div>
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="tune-horizon" className="font-mono text-xs uppercase tracking-wider text-foreground">
                    Confidentiality horizon
                  </label>
                  <span className="font-mono text-xs tabular-nums text-primary">{ctx.horizon ?? 2030}</span>
                </div>
                <Slider
                  id="tune-horizon"
                  min={2026} max={2045} step={1}
                  value={[ctx.horizon ?? 2030]}
                  onValueChange={([v]) => { onTune(selected, { ...ctx, horizon: v }); setLastTouched(true); }}
                  className="mt-2"
                  aria-label="Confidentiality horizon, year 2026 to 2045"
                />
              </div>
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="tune-complexity" className="font-mono text-xs uppercase tracking-wider text-foreground">
                    Replacement complexity
                  </label>
                  <span className="font-mono text-xs tabular-nums text-primary">{ctx.complexity ?? 2} / 3</span>
                </div>
                <Slider
                  id="tune-complexity"
                  min={1} max={3} step={1}
                  value={[ctx.complexity ?? 2]}
                  onValueChange={([v]) => { onTune(selected, { ...ctx, complexity: v }); setLastTouched(true); }}
                  className="mt-2"
                  aria-label="Replacement complexity, 1 to 3"
                />
              </div>
            </div>

            <div className="mt-6 flex items-start gap-2 border-t border-border pt-4">
              <SlidersHorizontal className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-xs leading-5 text-muted-foreground">
                Horizon past 2030 adds the harvest-now-decrypt-later weight:
                data collected today can be decrypted once the mechanism falls.
                Horizon past the mechanism&apos;s deadline adds the
                outlives-the-lifetime weight.
              </p>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Select a registered asset to tune its context.</p>
        )}
      </div>
    </div>
  );
}
