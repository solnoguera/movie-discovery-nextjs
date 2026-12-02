import type { Metadata } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import Link from "next/link";
import { SearchLink } from "@/components/SearchLink";
import { TrendingTabs } from "@/components/TrendingTabs";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Movie Discovery", template: "%s · Movie Discovery" },
  description: "What the world is watching today, powered by TMDB.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg font-sans">
        <header className="absolute inset-x-0 top-0 z-20">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-4 py-5 min-[360px]:px-5 sm:gap-3 sm:px-8">
            <Link
              href="/"
              className="rounded font-display text-lg tracking-tight whitespace-nowrap text-zinc-50 outline-hidden focus-visible:ring-2 focus-visible:ring-white/60 min-[360px]:text-xl sm:text-2xl"
            >
              Movie Discovery
            </Link>
            <div className="flex items-center gap-1.5 sm:gap-3">
              <TrendingTabs />
              <SearchLink />
            </div>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="mx-auto w-full max-w-[1400px] px-5 py-10 text-xs text-zinc-400 sm:px-8">
          This product uses the{" "}
          <a
            href="https://www.themoviedb.org"
            className="underline underline-offset-2 hover:text-zinc-300"
          >
            TMDB API
          </a>{" "}
          but is not endorsed or certified by TMDB.
        </footer>
      </body>
    </html>
  );
}
