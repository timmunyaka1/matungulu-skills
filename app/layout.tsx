import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import Link from "next/link";
import { site } from "@/lib/site";
import { isDemo } from "@/lib/supabase";
import "./globals.css";

// Self-hosted by Next.js: no requests to Google from the visitor's phone.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-instrument", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${site.name} — fundis and services in Matungulu`, template: `%s · ${site.name}` },
  description: site.tagline,
};

export const viewport: Viewport = { themeColor: "#f6f3ec", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${instrument.variable}`}>
      <body className="flex min-h-screen flex-col">
        {isDemo && (
          <div className="bg-ink px-4 py-1.5 text-center text-[13px] text-paper/80">
            Demo mode: these listings are samples. Connect Supabase to go live.
          </div>
        )}
        <header>
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
            <Link href="/" className="shrink-0 text-[17px] font-semibold tracking-[-0.02em] text-ink sm:text-[19px]" aria-label={`${site.name} home`}>
              Matungulu<span className="serif ml-1 text-[20px] font-normal text-accent sm:text-[22px]">skills</span>
            </Link>
            <div className="flex items-center gap-3.5 text-sm sm:gap-5">
              <Link href="/search" className="link-grow text-muted hover:text-ink">
                Browse
              </Link>
              <Link href="/boda" className="link-grow text-muted hover:text-ink">
                Boda
              </Link>
              <Link href="/about" className="link-grow hidden text-muted hover:text-ink sm:inline">
                About
              </Link>
              <Link href="/list" aria-label="List my skill" className="btn-ink min-h-10 px-3.5 py-2 text-sm whitespace-nowrap sm:px-4">
                <span className="sm:hidden">List free</span>
                <span className="hidden sm:inline">List my skill</span>
              </Link>
            </div>
          </nav>
        </header>
        <main className="w-full flex-1">{children}</main>
        <footer className="mt-16 border-t border-ink/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-muted sm:px-8">
            <p>
              Free for everyone in Matungulu Sub-County. <span className="serif text-[17px] text-ink">No fees, no commissions.</span>
            </p>
            <p className="flex gap-5">
              <Link href="/about" className="link-grow hover:text-ink">
                About &amp; privacy
              </Link>
              {site.repoUrl && (
                <a href={site.repoUrl} className="link-grow hover:text-ink">
                  Open source
                </a>
              )}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
