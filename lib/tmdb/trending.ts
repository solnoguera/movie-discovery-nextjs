// Pure: raw list bodies (trending, search) → domain lists (DESIGN.md §3–§4).
// No `server-only`, no token, so the "none valid → throw" rule is
// unit-testable (like D8/D10).
import { TmdbUpstreamError } from "./classify";
import { logWarn, type LogContext } from "./log";
import { toMovieSummary } from "./mappers";
import { ListResponseSchema, MovieListItemSchema } from "./schemas";
import type { MovieSummary } from "./types";

/** Hero + grid #2–#20 (D12); also TMDB's page size for search (D16). Bounds
 *  the work if TMDB ever sends more. */
export const TRENDING_LIMIT = 20;

export type MovieList = { movies: MovieSummary[]; totalResults: number };

/**
 * Shared list rules: per-item validation, invalid items dropped and logged,
 * duplicate ids dropped, capped at 20. Items present but none valid = TMDB
 * changed its contract → throw (never cache or show an empty list for it).
 */
export function parseMovieList(
  body: unknown,
  ctx: LogContext,
  label: string,
): MovieList {
  const envelope = ListResponseSchema.safeParse(body);
  if (!envelope.success) {
    throw new TmdbUpstreamError(
      200,
      "unexpected_shape",
      `Unexpected ${label} response shape`,
    );
  }

  const items = envelope.data.results;
  const movies: MovieSummary[] = [];
  const seen = new Set<number>();

  for (const [index, item] of items.entries()) {
    if (movies.length === TRENDING_LIMIT) break;
    const parsed = MovieListItemSchema.safeParse(item);
    if (!parsed.success) {
      logWarn("tmdb_item_dropped", { id: itemId(item), ...ctx });
      continue;
    }
    if (seen.has(parsed.data.id)) continue; // duplicate ids would collide as React keys
    seen.add(parsed.data.id);
    movies.push({ ...toMovieSummary(parsed.data), rank: index + 1 });
  }

  if (items.length > 0 && movies.length === 0) {
    throw new TmdbUpstreamError(
      200,
      "no_valid_items",
      `No valid ${label} items`,
    );
  }

  return {
    movies,
    totalResults: Math.max(envelope.data.total_results ?? 0, movies.length),
  };
}

export function parseTrendingBody(
  body: unknown,
  ctx: LogContext,
): MovieSummary[] {
  return parseMovieList(body, ctx, "trending").movies;
}

export function parseSearchBody(body: unknown, ctx: LogContext): MovieList {
  return parseMovieList(body, ctx, "search");
}

function itemId(item: unknown): number | null {
  return typeof item === "object" &&
    item !== null &&
    "id" in item &&
    typeof item.id === "number"
    ? item.id
    : null;
}
