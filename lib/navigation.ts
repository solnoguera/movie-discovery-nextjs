// Last trending tab the visitor saw, for the detail page's Back link (D13).
// Module state: survives client-side navigation, resets on a full reload
// (then Back goes to "/"). Exposed through functions because importers can't
// reassign an exported `let`.

export type TrendingPath = "/" | "/week";

const TRENDING_PATHS: readonly TrendingPath[] = ["/", "/week"];

/** The trending tab a pathname belongs to, or null (tabs hidden). Exact match:
 *  `/week/` is normalized by Next; `/weekly` or `/movie/1` are not tabs. */
export function activeTrendingPath(pathname: string): TrendingPath | null {
  return TRENDING_PATHS.find((p) => p === pathname) ?? null;
}

let lastTrendingPath: TrendingPath = "/";

export function setLastTrendingPath(path: TrendingPath): void {
  lastTrendingPath = path;
}

export function getLastTrendingPath(): TrendingPath {
  return lastTrendingPath;
}
