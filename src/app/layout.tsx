import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "SettleLoop — Trip’s over. Now sort the money.",
  description:
    "Paste your messy notes in English or Hinglish. Check the details, then see exactly who pays whom and why.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#F5F6FD] text-[#161A3A] antialiased flex flex-col">
        <header className="w-full">
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-6 py-6">
            <Link
              href="/"
              className="font-display text-2xl font-bold text-[#161A3A] no-underline hover:opacity-90"
            >
              SettleLoop
            </Link>

            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-4 sm:gap-6 text-sm font-medium"
            >
              <Link
                href="/discovery"
                className="hidden sm:inline-block text-[#464B6B] hover:text-[#161A3A] transition-colors"
              >
                Discovery
              </Link>
              <Link
                href="/research"
                className="hidden sm:inline-block text-[#464B6B] hover:text-[#161A3A] transition-colors"
              >
                Research
              </Link>
              <Link
                href="/metrics"
                className="hidden sm:inline-block text-[#464B6B] hover:text-[#161A3A] transition-colors"
              >
                Metrics
              </Link>
              <Link
                href="/app"
                className="rounded-full bg-[#161A3A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#232680] transition-colors"
              >
                Try it free
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="px-6 py-8 text-center text-sm text-[#464B6B]">
          <p>
            Independent student concept. Not affiliated with, endorsed by or
            branded as Splitwise.
          </p>
          <div className="mt-2 flex justify-center gap-5 text-xs">
            <Link href="/app" className="text-[#3438B8] hover:text-[#232680] underline">
              App
            </Link>
            <Link href="/discovery" className="text-[#3438B8] hover:text-[#232680] underline">
              Discovery
            </Link>
            <Link href="/research" className="text-[#3438B8] hover:text-[#232680] underline">
              Research
            </Link>
            <Link href="/metrics" className="text-[#3438B8] hover:text-[#232680] underline">
              Metrics
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
