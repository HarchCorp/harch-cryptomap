import type { Metadata } from "next";
import { Inter, Space_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/dashboard/site-header";
import { SiteFooter } from "@/components/dashboard/site-footer";

// Harch brand fonts (fixed by the HarchCorp brand system):
// Inter for display + body, Space Mono for data/numbers/code.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Harch CryptoMap — Cryptographic Intelligence, mapped",
    template: "%s — Harch CryptoMap",
  },
  description:
    "Where your organization depends on RSA, ECC and other cryptographic mechanisms — inventoried, risk-prioritized against the NIST IR 8547 timeline, and turned into a migration queue. Laboratory prototype, defensive only.",
  metadataBase: new URL("https://app.harchsecurity.tech"),
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${spaceMono.variable} font-sans antialiased`}>
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
