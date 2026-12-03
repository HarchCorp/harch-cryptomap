import Link from "next/link";
import { Radar } from "lucide-react";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/demo", label: "Lab demo" },
  { href: "/methodology", label: "Methodology" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Harch CryptoMap — home">
          <span className="flex size-7 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <Radar className="size-4" aria-hidden="true" />
          </span>
          <span className="font-mono text-sm font-bold tracking-tight text-foreground">
            HARCH<span className="text-primary">·</span>CRYPTOMAP
          </span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:px-3"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="https://harchsecurity.tech/en/crypto-intelligence"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 hidden rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:border-primary hover:text-foreground sm:block"
          >
            Harch Security ↗
          </a>
        </nav>
      </div>
    </header>
  );
}
