import Link from "next/link";

/** Header link to /search (D16): "Search" with an icon on desktop, icon only
 *  on mobile; aria-label keeps the name the same at every width. */
export function SearchLink() {
  return (
    <Link
      href="/search"
      aria-label="Search"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-black/65 text-sm font-medium text-zinc-100 ring-1 ring-white/10 outline-hidden backdrop-blur-md transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 sm:w-auto sm:px-3.5"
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
