"use client";

import { useMemo } from "react";
import { CryptoAsset } from "@/lib/risk";

/**
 * Family palette — categorical and distinguishable on ink, semantically
 * anchored: acid for the headline quantum-vulnerable family (RSA), sand for
 * EC, ivory for Ed25519, stone for symmetric families, red for disallowed
 * (SHA-1), green for the post-quantum standards.
 */
const FAMILY_STYLE: Record<string, { color: string; label: string }> = {
  RSA: { color: "var(--chart-1)", label: "RSA" },      // acid #fcff55
  EC: { color: "#71865d", label: "EC" },               // sage — house accent, distinct from acid
  Ed25519: { color: "var(--chart-2)", label: "Ed25519" }, // ivory #d8d2c4
  HMAC: { color: "var(--chart-3)", label: "HMAC" },    // stone #8a8478
  SHA2: { color: "#a29a7f", label: "SHA-2" },
  AES: { color: "var(--chart-3)", label: "AES" },
  "SHA-1": { color: "var(--chart-5)", label: "SHA-1" },  // red
  "ML-KEM": { color: "var(--chart-4)", label: "ML-KEM" }, // green
  "ML-DSA": { color: "var(--chart-4)", label: "ML-DSA" },
};

/** Normalize an asset algorithm to a family. JWT JOSE identifiers
 * (rs256/es256/hs256) and certificate OIDs map onto their families. */
export function familyOf(algorithm: string | null | undefined): string {
  const algo = (algorithm ?? "unknown").toLowerCase();
  if (algo.includes("rsa") || algo === "rs256") return "RSA";
  if (algo.includes("ec") || algo === "es256" || algo.includes("ecdsa")) return "EC";
  if (algo.includes("ed25519")) return "Ed25519";
  if (algo.startsWith("ml-kem") || algo.includes("kyber")) return "ML-KEM";
  if (algo.startsWith("ml-dsa") || algo.includes("dilithium")) return "ML-DSA";
  if (algo.includes("sha1") || algo.startsWith("sha-1")) return "SHA-1";
  if (algo.startsWith("hs256") || algo.startsWith("hmac")) return "HMAC";
  if (algo.startsWith("sha")) return "SHA2";
  if (algo.startsWith("aes")) return "AES";
  return algo || "unknown";
}

function styleFor(family: string) {
  return (
    FAMILY_STYLE[family] ?? { color: "var(--chart-3)", label: family.toUpperCase() }
  );
}

export function FamilyDonut({ assets }: { assets: CryptoAsset[] }) {
  const slices = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of assets) {
      const family = familyOf(a.algorithm);
      counts.set(family, (counts.get(family) ?? 0) + 1);
    }
    const total = assets.length || 1;
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    // cumulative offsets computed immutably, before the map
    const offsets: number[] = [];
    let acc = 0;
    for (const [, count] of sorted) {
      offsets.push(acc);
      acc += count / total;
    }
    return sorted.map(([family, count], i) => ({
      family,
      count,
      frac: count / total,
      offset: offsets[i],
      ...styleFor(family),
    }));
  }, [assets]);

  const R = 56;
  const C = 2 * Math.PI * R;
  const GAP = 3; // px of ink between segments — keeps same-tone slices countable
  const total = assets.length;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
      <svg
        viewBox="0 0 140 140"
        className="size-36 shrink-0 -rotate-90"
        role="img"
        aria-label={`Algorithm family distribution over ${total} assets: ${slices
          .map((s) => `${s.label} ${s.count}`)
          .join(", ")}`}
      >
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--band)" strokeWidth="16" />
        {slices.map((s) => (
          <circle
            key={s.family}
            cx="70"
            cy="70"
            r={R}
            fill="none"
            stroke={s.color}
            strokeWidth="16"
            strokeDasharray={`${Math.max(s.frac * C - GAP, 2)} ${C}`}
            strokeDashoffset={-s.offset * C}
          />
        ))}
        <circle cx="70" cy="70" r={R - 14} fill="var(--ink-2)" />
      </svg>
      <ul className="w-full min-w-0 space-y-2">
        {slices.map((s) => (
          <li key={s.family} className="flex items-center gap-3 text-sm">
            <span
              className="size-2.5 shrink-0 rounded-sm"
              style={{ background: s.color }}
              aria-hidden="true"
            />
            <span className="w-20 shrink-0 font-mono text-xs font-bold uppercase tracking-wider text-foreground">
              {s.label}
            </span>
            <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">
              {s.count} · {Math.round(s.frac * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function KindBars({ assets }: { assets: CryptoAsset[] }) {
  const bars = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of assets) counts.set(a.kind, (counts.get(a.kind) ?? 0) + 1);
    const max = Math.max(...counts.values(), 1);
    return [...counts.entries()]
      .map(([kind, count]) => ({ kind, count, w: (count / max) * 100 }))
      .sort((a, b) => b.count - a.count);
  }, [assets]);
  return (
    <ul className="space-y-3">
      {bars.map((b) => (
        <li key={b.kind} className="text-sm">
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-xs uppercase tracking-wider text-foreground">
              {b.kind.replace(/-/g, " ")}
            </span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">{b.count}</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-band" aria-hidden="true">
            <div
              className="h-full rounded-full bg-chart-2 transition-all"
              style={{ width: `${b.w}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
