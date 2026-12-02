"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Header link to /search (D16): "Search" with an icon on desktop, icon only
 *  on mobile; aria-label keeps the name the same at every width. Marked as
 *  the current page on /search, like the trending tabs. */
export function SearchLink() {
  const current = usePathname() === "/search";
  return (
    <Link
      href="/search"
      aria-label="Search"
      aria-current={current ? "page" : undefined}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-sm font-medium ring-1 ring-white/10 outline-hidden backdrop-blur-md transition-colors focus-visible:ring-2 focus-visible:ring-white/70 sm:w-auto sm:px-3.5 ${
        current
          ? "bg-accent text-bg forced-colors:underline forced-colors:underline-offset-4"
          : "bg-black/65 text-zinc-100 hover:text-white"
      }`}
    >
      <svg
        viewBox="0 0 20 20"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        aria-hidden
      >
        <circle cx="9" cy="9" r="5.5" />
        <path d="m13.2 13.2 3.8 3.8" strokeLinecap="round" />
      </svg>
      <span className="hidden sm:inline">Search</span>
    </Link>
  );
}
