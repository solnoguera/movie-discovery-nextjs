// Public, procedure-shaped API for pages: validated input, typed domain output.
import "server-only";
import { z } from "zod";
import { tmdbFetch } from "./client";
import { TmdbUpstreamError } from "./classify";
import { logWarn } from "./log";
import { toMovieSummary } from "./mappers";
import { ListResponseSchema, MovieListItemSchema } from "./schemas";
import type { MovieSummary, TrendingWindow } from "./types";

export type { MovieSummary, TrendingWindow } from "./types";

const TrendingWindowSchema = z.enum(["day", "week"]);

export async function getTrending(
  window: TrendingWindow,
): Promise<MovieSummary[]> {
  const validWindow = TrendingWindowSchema.parse(window);
  const route = `trending_${validWindow}`;
  const path = `/trending/movie/${validWindow}`;

  const result = await tmdbFetch({
    path,
    params: { language: "en-US" },
    route,
  });
  if (!result.found) {
    throw new TmdbUpstreamError(404, "TMDB trending endpoint not found");
  }

  const envelope = ListResponseSchema.safeParse(result.body);
  if (!envelope.success) {
    throw new TmdbUpstreamError(
      200,
      "TMDB trending response has an unexpected shape",
    );
  }

  const movies: MovieSummary[] = [];
  for (const item of envelope.data.results) {
    const parsed = MovieListItemSchema.safeParse(item);
    if (parsed.success) {
      movies.push(toMovieSummary(parsed.data));
    } else {
      logWarn("tmdb_item_dropped", { id: itemId(item), path, route });
    }
  }

  // Items present but none valid = TMDB changed its contract. Throw instead of
  // caching an empty grid for an hour (DESIGN.md §4).
  if (envelope.data.results.length > 0 && movies.length === 0) {
    throw new TmdbUpstreamError(
      200,
      "No valid trending items: TMDB contract changed?",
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
