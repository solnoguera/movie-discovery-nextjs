// Last trending tab the visitor saw, for the detail page's Back link (D13).
// Module state: survives client-side navigation, resets on a full reload
// (then Back goes to "/"). Exposed through functions because importers can't
// reassign an exported `let`.

export type TrendingPath = "/" | "/week";

let lastTrendingPath: TrendingPath = "/";

export function setLastTrendingPath(path: TrendingPath): void {
  lastTrendingPath = path;
}

export function getLastTrendingPath(): TrendingPath {
  return lastTrendingPath;
}
