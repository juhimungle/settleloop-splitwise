import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "SettleLoop — Calm 7-Day Group Expense Closure",
  description:
    "Turn messy trip, flatmate, or lunch notes into verified splits and neutral wrap-up summaries—without awkward reminders.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF8F5] text-slate-800 antialiased flex flex-col">
        <header className="sticky top-0 z-30 border-b border-[#E7E2D8] bg-[#FAF8F5]/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 py-3.5">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-bold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-lg"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-sm font-bold text-white shadow-sm">
                SL
              </span>
              <span className="text-lg tracking-tight">SettleLoop</span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-3 sm:gap-5 text-sm font-medium"
            >
              <Link
                href="/#how-it-works"
                className="hidden sm:inline-block text-slate-600 hover:text-slate-900 transition-colors"
              >
                How it works
              </Link>
              <Link
                href="/discovery"
                className="hidden md:inline-block text-slate-600 hover:text-slate-900 transition-colors"
              >
                Discovery
              </Link>
              <Link
                href="/research"
                className="hidden md:inline-block text-slate-600 hover:text-slate-900 transition-colors"
              >
                Research
              </Link>
              <Link
                href="/metrics"
                className="hidden md:inline-block text-slate-600 hover:text-slate-900 transition-colors"
              >
                Metrics
              </Link>
              <Link
                href="/app"
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition"
              >
                Try it free
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-[#E7E2D8] bg-white/80">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600">
            <div className="space-y-1">
              <p className="font-semibold text-slate-800">
                SettleLoop — Independent Student Concept
              </p>
              <p>
                Not affiliated with, endorsed by, or branded as Splitwise. Never
                moves money, holds credentials, or contacts anyone.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 font-medium">
              <Link href="/app" className="hover:text-teal-800 underline">
                Try it free
              </Link>
              <Link href="/discovery" className="hover:text-teal-800 underline">
                Discovery
              </Link>
              <Link href="/research" className="hover:text-teal-800 underline">
                Research
              </Link>
              <Link href="/metrics" className="hover:text-teal-800 underline">
                Metrics
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
