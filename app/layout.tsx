import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MarketLens: business feasibility modelling for Pakistan",
  description: "Test a small-business idea with transparent break-even, cash-flow, sensitivity and scenario analysis.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur">
          <nav className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="grid h-6 w-6 place-items-center rounded bg-ink text-[11px] text-white">M</span>MarketLens
            </Link>
            <div className="flex items-center gap-6 text-sm text-muted">
              <Link href="/about" className="hover:text-ink">Methodology</Link>
              <Link href="/model" className="rounded-md bg-ink px-3 py-1.5 text-white hover:bg-accent">Start modelling</Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line text-xs text-muted">
          <div className="mx-auto max-w-6xl px-6 py-6 flex flex-col gap-1 md:flex-row md:justify-between">
            <span>MarketLens. Amounts in PKR.</span>
            <span>Projections follow from the assumptions you enter. They are estimates, not guarantees.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
