import Link from "next/link";

const ECOSYSTEM = [
  {
    href: "https://github.com/HarchCorp/harch-crypto-engine",
    label: "Engine",
    note: "discovery + risk (Python)",
  },
  {
    href: "https://github.com/HarchCorp/harch-crypto-lab",
    label: "Research lab",
    note: "mathematics, separated",
  },
  {
    href: "https://github.com/HarchCorp/harch-crypto-docs",
    label: "Docs",
    note: "ADRs + methodology",
  },
  {
    href: "https://harchsecurity.tech/en/crypto-intelligence",
    label: "The branch",
    note: "harchsecurity.tech",
  },
  {
    href: "https://harchsecurity.tech/en/pqc-assessment",
    label: "PQC assessment",
    note: "published fees",
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-ink-2">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <p className="font-mono text-sm font-bold text-foreground">
              HARCH<span className="text-primary">·</span>CRYPTOMAP
            </p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              The Cryptographic Intelligence product application of the Harch
              Cryptographic Intelligence &amp; Post-Quantum Readiness branch.
              Laboratory prototype — defensive discovery only; it never
              attempts to break, stress or weaken any cryptographic mechanism.
            </p>
            <p className="mt-4 font-mono text-xs text-muted-foreground">
              © 2026 HarchCorp — proprietary. All rights reserved.
            </p>
          </div>
          <div>
            <p className="eyebrow">Ecosystem</p>
            <ul className="mt-3 space-y-2.5">
              {ECOSYSTEM.map((e) => (
                <li key={e.href}>
                  <a
                    href={e.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-baseline gap-2 text-sm text-foreground hover:text-primary"
                  >
                    <span className="font-medium">{e.label} ↗</span>
                    <span className="text-xs text-muted-foreground">{e.note}</span>
                  </a>
                </li>
              ))}
              <li>
                <Link href="/methodology" className="text-sm text-foreground hover:text-primary">
                  Methodology — the risk engine, documented
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
