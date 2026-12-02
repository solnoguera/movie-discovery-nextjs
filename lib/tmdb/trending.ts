// Pure: raw trending body → domain list (DESIGN.md §3–§4). No `server-only`,
// no token, so the "none valid → throw" rule is unit-testable (like D8/D10).
import { TmdbUpstreamError } from "./classify";
import { logWarn, type LogContext } from "./log";
import { toMovieSummary } from "./mappers";
import { ListResponseSchema, MovieListItemSchema } from "./schemas";
import type { MovieSummary } from "./types";

/** Hero + grid #2–#20 (D12). Also bounds work if TMDB ever sends more. */
export const TRENDING_LIMIT = 20;

export function parseTrendingBody(
  body: unknown,
  ctx: LogContext,
): MovieSummary[] {
  const envelope = ListResponseSchema.safeParse(body);
  if (!envelope.success) {
    throw new TmdbUpstreamError(
      200,
      "unexpected_shape",
      "Unexpected trending response shape",
    );
  }

  const items = envelope.data.results;
  const movies: MovieSummary[] = [];
  const seen = new Set<number>();

  for (const item of items) {
    if (movies.length === TRENDING_LIMIT) break;
    const parsed = MovieListItemSchema.safeParse(item);
    if (!parsed.success) {
      logWarn("tmdb_item_dropped", { id: itemId(item), ...ctx });
      continue;
    }
    if (seen.has(parsed.data.id)) continue; // duplicate ids would collide as React keys
    seen.add(parsed.data.id);
    movies.push(toMovieSummary(parsed.data));
  }

  // Items present but none valid = TMDB changed its contract. Throw instead of
  // caching an empty grid for an hour.
  if (items.length > 0 && movies.length === 0) {
    throw new TmdbUpstreamError(
      200,
      "no_valid_items",
      "No valid trending items",
    );
  }

  return movies;
}

function itemId(item: unknown): number | null {
  return typeof item === "object" &&
    item !== null &&
    "id" in item &&
    typeof item.id === "number"
    ? item.id
    : null;
}
