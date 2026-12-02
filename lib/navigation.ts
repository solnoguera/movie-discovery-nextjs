// Navigation helpers (D12, D13). Pure.
//
// lastListPath: the last list the visitor saw (a trending tab or a search),
// for the detail page's Back link. Module state: survives client-side
// navigation, resets on a full reload (then Back goes to "/"). Exposed through
// functions because importers can't reassign an exported `let`.

export type TrendingPath = "/" | "/week";
/** "/", "/week", "/search" or "/search?q=…" (always an in-site path). */
export type ListPath = TrendingPath | "/search" | `/search?q=${string}`;

const TRENDING_PATHS: readonly TrendingPath[] = ["/", "/week"];

/** The trending tab a pathname belongs to, or null (tabs hidden). Exact match:
 *  `/week/` is normalized by Next; `/weekly` or `/movie/1` are not tabs. */
export function activeTrendingPath(pathname: string): TrendingPath | null {
  return TRENDING_PATHS.find((p) => p === pathname) ?? null;
}

/** The list path for a search as the user typed it (raw, URL-encoded). */
export function searchListPath(rawQuery: string): ListPath {
  // toWellFormed: a lone surrogate (half an emoji) would make
  // encodeURIComponent throw.
  return rawQuery
    ? `/search?q=${encodeURIComponent(rawQuery.toWellFormed())}`
    : "/search";
}

/** Accessible name of the Back link for a destination. */
export function backLabel(path: ListPath): string {
  return path.startsWith("/search")
    ? "Back to search results"
    : "Back to trending";
}

let lastListPath: ListPath = "/";

export function setLastListPath(path: ListPath): void {
  lastListPath = path;
}

export function getLastListPath(): ListPath {
  return lastListPath;
}
