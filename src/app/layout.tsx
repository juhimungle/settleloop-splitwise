import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "SettleLoop — Independent Shared-Expense Discovery & MVP Concept",
  description:
    "Independent student PM case study exploring why shared expenses stay open past 7 days.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-950 text-center">
          <span className="font-semibold">Independent Student Concept:</span>{" "}
          Not affiliated with, endorsed by, or branded as Splitwise. Never
          collects UPI IDs, bank details, phone numbers, or real names.
        </div>
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white">
                SL
              </span>
              <span>SettleLoop</span>
            </Link>
            <nav className="flex items-center gap-1.5 text-xs sm:text-sm font-medium">
              <Link
                href="/"
                className="rounded-lg bg-teal-700 px-3 py-1.5 text-white hover:bg-teal-800"
              >
                MVP
              </Link>
              <Link
                href="/discovery"
                className="rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
              >
                Discovery
              </Link>
              <Link
                href="/research"
                className="rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
              >
                Research
              </Link>
              <Link
                href="/metrics"
                className="rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
              >
                Metrics &amp; Risks
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
