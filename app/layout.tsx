import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { isDemo } from "@/lib/supabase";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${site.name} — fundis and services in Matungulu`, template: `%s · ${site.name}` },
  description: site.tagline,
};

export const viewport: Viewport = { themeColor: "#19642f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        {isDemo && (
          <div className="bg-amber-100 px-4 py-1.5 text-center text-sm text-amber-900">
            Demo mode: these listings are samples. Connect Supabase to go live (see README).
          </div>
        )}
        <header className="bg-brand-800 text-white">
          <nav className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="text-lg font-bold tracking-tight">
              {site.name}
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/search" className="hover:underline">
                Browse
              </Link>
              <Link href="/about" className="hidden hover:underline sm:inline">
                About
              </Link>
              <Link href="/list" className="rounded-lg bg-white px-3 py-1.5 font-semibold text-brand-800 hover:bg-brand-50">
                List my skill
              </Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-stone-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-2 px-4 py-5 text-sm text-stone-600">
            <p>Free for everyone in Matungulu Sub-County. No fees, no commissions.</p>
            <p className="flex gap-4">
              <Link href="/about" className="hover:underline">
                About &amp; privacy
              </Link>
              {site.repoUrl && (
                <a href={site.repoUrl} className="hover:underline">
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
