import Link from "next/link";
import { ArrowRight, FileDown, ListOrdered, Radar, Search, ShieldCheck, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/dashboard/status-badge";

const STEPS = [
  {
    icon: Search,
    n: "01",
    title: "Discover",
    body: "Inventory where the estate depends on cryptographic mechanisms: X.509 certificates, keys and published public keys on disk, live TLS endpoints, SSH host keys, JOSE artefacts (JWT/JWK), and cryptographic references in source code.",
  },
  {
    icon: ListOrdered,
    n: "02",
    title: "Prioritize",
    body: "A documented, deterministic risk engine scores every asset: quantum vulnerability against the NIST IR 8547 timeline, key strength, data sensitivity, confidentiality horizon (harvest-now-decrypt-later) and replacement complexity.",
  },
  {
    icon: FileDown,
    n: "03",
    title: "Report",
    body: "An ordered, justified migration queue and a board-readable report: inventory, exposure summary, priorities, dependencies, and a sequenced roadmap — plus a CBOM-flavoured export.",
  },
];

const FACTS = [
  { k: "2024", v: "FIPS 203 / 204 / 205 published (ML-KEM, ML-DSA, SLH-DSA)" },
  { k: "2026", v: "NIST IR 8547 final (Oct 27): deprecation after 2030, disallowance after 2035" },
  { k: "2030", v: "US federal key-establishment deadline (Dec 31) — quantum-vulnerable public-key deprecated at any key size" },
  { k: "2031", v: "US federal signature deadline (Dec 31) for high-value assets" },
  { k: "2035", v: "Quantum-vulnerable algorithms disallowed" },
];

export default function Home() {
  return (
    <>
      {/* hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <StatusBadge />
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
            Cryptographic intelligence,{" "}
            <span className="text-primary">mapped.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
            Harch CryptoMap shows where your organization depends on RSA, ECC
            and other cryptographic mechanisms, ranks that exposure against the
            published NIST post-quantum timeline, and turns it into a migration
            queue your teams can execute.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="font-medium">
              <Link href="/demo">
                Open the lab demo <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-border">
              <Link href="/methodology">Read the methodology</Link>
            </Button>
          </div>
          <p className="mt-6 max-w-xl font-mono text-xs leading-5 text-muted-foreground">
            Defensive only — discovery and classification. This engine never
            attempts to break, stress or weaken any cryptographic mechanism.
          </p>
        </div>
      </section>

      {/* three steps */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow">What it does</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <Card key={s.n} className="hairline border-border bg-card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-primary">{s.n}</span>
                    <s.icon className="size-5 text-muted-foreground" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-xl font-semibold text-foreground">{s.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{s.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* timeline facts */}
      <section className="border-b border-border bg-ink-2">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <p className="eyebrow">Why now</p>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                The deadlines are published.
              </h2>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Every date below is traceable to a public publication — NIST
                IR 8547 (final, October 27, 2026), the FIPS 203/204/205
                standards, and the US federal migration deadlines they set.
                Data whose confidentiality must outlive 2030 is exposed to
                harvest-now-decrypt-later collection today.
              </p>
            </div>
            <ul className="divide-y divide-border border-y border-border">
              {FACTS.map((f) => (
                <li key={f.k} className="flex items-baseline gap-5 py-4">
                  <span className="w-16 shrink-0 font-mono text-sm font-bold text-primary">{f.k}</span>
                  <span className="text-sm leading-6 text-foreground">{f.v}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* honest scope */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="md:col-span-1">
              <p className="eyebrow">Honest status</p>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">
                What exists, stated exactly.
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:col-span-2">
              <Card className="hairline border-border bg-card">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2">
                    <Radar className="size-4 text-primary" aria-hidden="true" />
                    <p className="font-medium text-foreground">Exists in the laboratory</p>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-sm leading-6 text-muted-foreground">
                    <li>— Discovery engine, tested on lab infrastructure (18/18 selftest, CI on every push)</li>
                    <li>— Deterministic risk engine with fixed, documented weights</li>
                    <li>— Markdown / JSON / CBOM report export</li>
                    <li>— This application: the dashboard over the lab dataset</li>
                  </ul>
                </CardContent>
              </Card>
              <Card className="hairline border-border bg-card">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2">
                    <GitBranch className="size-4 text-muted-foreground" aria-hidden="true" />
                    <p className="font-medium text-foreground">Deliberately not claimed</p>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-sm leading-6 text-muted-foreground">
                    <li>— No deployed production product; no client estate has been scanned</li>
                    <li>— No attack capability of any kind — theoretical research stays in the separated research lab</li>
                    <li>— No certification, no client names, no operational history</li>
                    <li>— Commercial engagements run under written authorization, on a scope defined with the client</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
          <div className="mt-10 flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
            <ShieldCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm leading-6 text-foreground">
              The separation charter between the mathematical research
              laboratory and the commercial product is published on{" "}
              <a
                href="https://harchsecurity.tech/en/crypto-intelligence"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline decoration-primary/50 underline-offset-4 hover:text-primary"
              >
                the branch page
              </a>{" "}
              and in every repository of the ecosystem.
            </p>
          </div>
        </div>
      </section>

      {/* commercial conversion path — chantier 35 */}
      <section className="border-b border-border bg-ink-2">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[2fr_1fr] lg:items-center">
            <div>
              <p className="eyebrow">From the lab to your estate</p>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                The methodology behind this dashboard is a purchasable assessment.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
                A Post-Quantum Exposure Assessment delivered by Harch Security
                engineers: one defined scope, one written report, one published
                fee — three fixed-fee tiers (€1,900 / €4,900 / €12,500 ex.
                VAT), with the cryptographic inventory and NIST IR 8547
                ranking this application demonstrates on the lab dataset.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3">
              <Button asChild size="lg" className="font-medium">
                <a
                  href="https://harchsecurity.tech/en/pqc-assessment"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  See the published fees <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-border">
                <Link href="/methodology">What the assessment delivers</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
