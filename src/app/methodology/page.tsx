import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { KB, NIST_DATES, W } from "@/lib/risk";

export const metadata: Metadata = {
  title: "Methodology",
  description:
    "The Harch CryptoMap risk engine, documented: fixed weights, published algorithm properties, the NIST IR 8547 timeline — same input, same output.",
};

const WEIGHTS: { name: string; value: number; why: string }[] = [
  { name: "Quantum-vulnerable public-key mechanism", value: W.QUANTUM, why: "Shor-relevant (RSA, EC, DH, Ed25519) — deprecated after 2030, disallowed after 2035 (NIST IR 8547)" },
  { name: "Already-broken classical mechanism", value: W.BROKEN, why: "e.g. 3DES — replace immediately, quantum is not the binding constraint" },
  { name: "SHA-1 in the signature path", value: W.SHA1, why: "disallowed after 2030 in FIPS-validated modules (NIST IR 8547)" },
  { name: "Key below accepted minimum", value: W.WEAK_KEY, why: "below the algorithm's accepted strength (e.g. RSA < 2048 bits)" },
  { name: "Data sensitivity", value: W.SENSITIVITY, why: "per tier, 1–5 — what the mechanism protects" },
  { name: "Harvest-now-decrypt-later", value: W.HNDL, why: "confidentiality horizon ≥ 2030 — data collected today can be decrypted once the mechanism falls" },
  { name: "Horizon ≥ 2035", value: W.HNDL_2035, why: "additional weight when data must outlive the disallowance date" },
  { name: "Replacement complexity", value: W.COMPLEXITY, why: "per tier, 1–3 — longer work starts earlier" },
  { name: "Already post-quantum", value: W.PQC, why: "ML-KEM / ML-DSA / SLH-DSA (FIPS 203/204/205) — migration target, zero pressure" },
];

const TIMELINE = [
  { year: "Aug 2024", event: "FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA) published — the migration targets" },
  { year: "Mar 2025", event: "HQC selected as an additional KEM standard" },
  { year: "Oct 27, 2026", event: "NIST IR 8547 final: quantum-vulnerable public-key algorithms deprecated after 2030 at ANY key size; disallowed after 2035" },
  { year: "Dec 31, 2030", event: "US federal deadline — key establishment on high-value assets" },
  { year: "Dec 31, 2031", event: "US federal deadline — signatures on high-value assets" },
  { year: "2035", event: "Quantum-vulnerable algorithms disallowed" },
];

export default function MethodologyPage() {
  const families = [...new Set(Object.values(KB).map((e) => e.family))].sort();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="eyebrow">Methodology</p>
      <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
        The risk engine, documented. Same input, same output.
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
        The engine classifies <em>published properties</em> of algorithms — it
        never measures or attempts to break anything. Every weight is fixed
        and documented; the score is a pure function of the asset and its
        validated context. This page documents exactly what ships in{" "}
        <a
          href="https://github.com/HarchCorp/harch-crypto-engine"
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
        >
          harch-crypto-engine
        </a>{" "}
        (Python) and its parity-tested TypeScript port in this application.
      </p>

      {/* timeline */}
      <section aria-labelledby="timeline-heading" className="mt-14">
        <h2 id="timeline-heading" className="text-2xl font-semibold tracking-tight text-foreground">
          The published timeline
        </h2>
        <ul className="mt-6 divide-y divide-border border-y border-border">
          {TIMELINE.map((t) => (
            <li key={t.year} className="flex flex-col gap-1 py-4 sm:flex-row sm:gap-6">
              <span className="w-32 shrink-0 font-mono text-sm font-bold text-primary">{t.year}</span>
              <span className="text-sm leading-6 text-foreground">{t.event}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 font-mono text-[11px] leading-5 text-muted-foreground">
          Dates as published — no projection onto other jurisdictions. Every
          entry is traceable to a public NIST publication.
        </p>
      </section>

      {/* weights */}
      <section aria-labelledby="weights-heading" className="mt-14">
        <h2 id="weights-heading" className="text-2xl font-semibold tracking-tight text-foreground">
          Scoring weights — fixed, documented, reproducible
        </h2>
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-band/60">
                <th className="px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Signal</th>
                <th className="px-4 py-3 text-right font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Weight</th>
                <th className="px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {WEIGHTS.map((w) => (
                <tr key={w.name}>
                  <td className="px-4 py-3 font-medium text-foreground">{w.name}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-primary">
                    {w.value === 0 ? "0" : `+${w.value}${w.name.includes("sensitivity") || w.name.includes("complexity") ? " × tier" : ""}`}
                  </td>
                  <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">{w.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          Sensitivity contributes 6 points per tier (max 30), complexity 4
          points per tier (max 12), and the harvest-now-decrypt-later block
          adds 15–20 points when the confidentiality horizon crosses the
          deadlines. A quantum-vulnerable mechanism protecting
          maximum-sensitivity, long-horizon, hard-to-replace data therefore
          tops the queue at 40 + 30 + 20 + 12 = 102 before key-strength
          penalties.
        </p>
      </section>

      {/* knowledge base */}
      <section aria-labelledby="kb-heading" className="mt-14">
        <h2 id="kb-heading" className="text-2xl font-semibold tracking-tight text-foreground">
          The knowledge base — published properties only
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          {Object.keys(KB).length} algorithm identifiers across {families.length}{" "}
          families: {families.join(", ")}. Each entry records whether the
          mechanism is quantum-vulnerable, its accepted minimum key strength,
          and its NIST status (deadline year{" "}
          {Object.entries(NIST_DATES).filter(([, v]) => v).map(([, v]) => v).filter((v, i, a) => a.indexOf(v) === i).sort().join(" / ")}).
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Card className="hairline border-border bg-card">
            <CardContent className="p-5">
              <p className="font-mono text-2xl font-bold text-primary">deprecated_2030</p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                RSA, EC, DH, Ed25519 — all key sizes. The migration must be
                planned now; HNDL-exposed data is at risk today.
              </p>
            </CardContent>
          </Card>
          <Card className="hairline border-border bg-card">
            <CardContent className="p-5">
              <p className="font-mono text-2xl font-bold text-chart-5">disallowed_2030</p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                SHA-1 in validated modules — signature paths must move before
                2030.
              </p>
            </CardContent>
          </Card>
          <Card className="hairline border-border bg-card">
            <CardContent className="p-5">
              <p className="font-mono text-2xl font-bold text-chart-4">pqc_standard</p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                ML-KEM, ML-DSA, SLH-DSA (FIPS 203/204/205) — the destinations.
                Zero migration pressure.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* dependency graph */}
      <section aria-labelledby="graph-heading">
        <h2 id="graph-heading" className="text-2xl font-semibold tracking-tight text-foreground">
          The dependency graph — evidence, not inference
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Assets do not float free: certificates match keys, endpoints
          present certificates, and business systems depend on all of them.
          The engine maps this as a three-layer graph — systems, assets,
          algorithms — where every edge is created only when a collector or
          the client-validated register produced evidence for it. No
          relationship is inferred, guessed or invented; the evidence string
          travels with the edge.
        </p>
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-band/60">
                <th className="px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Edge</th>
                <th className="px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Reads as</th>
                <th className="px-4 py-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Created only when</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-primary">protects</td>
                <td className="px-4 py-3 text-xs text-foreground">system → asset</td>
                <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">the asset register ties the mechanism to a business system (evidence: asset-register)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-primary">key_match</td>
                <td className="px-4 py-3 text-xs text-foreground">certificate → private key · certificate → public key · public key → private key</td>
                <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">the SPKI SHA-256 fingerprints match (evidence: spki-sha256 prefix); since engine v0.2.3 published public keys (PEM SPKI, OpenSSH .pub) participate — the certificate publishes that key material, the public half belongs to that private key</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-primary">issued_by</td>
                <td className="px-4 py-3 text-xs text-foreground">leaf certificate → CA certificate</td>
                <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">the issuer DN matches a CA subject DN (evidence: issuer-dn-match)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-primary">serves</td>
                <td className="px-4 py-3 text-xs text-foreground">TLS endpoint → certificate · SSH host key → certificate</td>
                <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">the live endpoint presented that certificate&apos;s SPKI (evidence: spki-sha256 prefix); since engine v0.2.3 SSH host keys carry their fingerprint from the SSH wire format (RFC 4253/5656/8709), so an SSH endpoint whose host key matches an inventory certificate links to it too</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-primary">uses_algorithm</td>
                <td className="px-4 py-3 text-xs text-foreground">asset → algorithm</td>
                <td className="px-4 py-3 text-xs leading-5 text-muted-foreground">the inventory records the mechanism on the asset (evidence: inventory)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
          Chains turn the graph into business impact: for every system that
          can reach a quantum-vulnerable algorithm, one deprecation chain
          records the trigger, the deadline (2030 deprecation / 2035
          disallowance per NIST IR 8547), the shortest dependency path, how
          many paths exist, and the score and reasons of the risk
          engine&apos;s result for the terminal asset. Since engine v0.2.0
          the graph is emitted by the engine itself from live collector
          evidence — SPKI hashes for key matches and serving, issuer DN
          matches for issuing; nothing is inferred offline.
        </p>
      </section>

      {/* determinism + defensive scope */}
      <section aria-labelledby="determinism-heading" className="mt-14 grid gap-5 md:grid-cols-2">
        <Card className="hairline border-border bg-card">
          <CardContent className="p-6">
            <h3 id="determinism-heading" className="text-lg font-semibold text-foreground">
              Deterministic by design
            </h3>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              The score is a pure function of (asset, context). Two runs over
              the same inventory produce the same queue — asserted in the
              application&apos;s test suite (parity, determinism and scoring
              vectors), and enforced between the Python engine and this
              application&apos;s TypeScript port by a parity test against
              the committed dataset.
            </p>
          </CardContent>
        </Card>
        <Card className="hairline border-border bg-card">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-foreground">Defensive scope, stated plainly</h3>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              The engine discovers and classifies. It never attempts to break,
              stress or weaken any cryptographic mechanism. Theoretical
              research (factorization, quantum algorithms) lives in the
              separated research laboratory and is never presented as an
              operational capability — the{" "}
              <a
                href="https://harchsecurity.tech/en/crypto-intelligence"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
              >
                separation charter
              </a>{" "}
              applies to this application too.
            </p>
          </CardContent>
        </Card>
      </section>

      <p className="mt-12 border-t border-border pt-6 font-mono text-xs leading-5 text-muted-foreground">
        Full methodology and architecture decision records:{" "}
        <a
          href="https://github.com/HarchCorp/harch-crypto-docs"
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
        >
          harch-crypto-docs
        </a>
        . Try it on the lab dataset:{" "}
        <Link href="/demo" className="text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary">
          the lab demo
        </Link>
        .
      </p>
    </div>
  );
}
