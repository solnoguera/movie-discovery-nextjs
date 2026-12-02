// Public, procedure-shaped API for pages: validated input, typed domain output.
import "server-only";
import { cache } from "react";
import { z } from "zod";
import { tmdbFetch } from "./client";
import { TmdbUpstreamError } from "./classify";
import { logTmdbError } from "./log";
import { parseMovieBody } from "./movie";
import { MovieIdSchema } from "./schemas";
import { parseTrendingBody } from "./trending";
import type { MovieDetail, MovieSummary, TrendingWindow } from "./types";

export type { MovieDetail, MovieSummary, TrendingWindow } from "./types";

const TrendingWindowSchema = z.enum(["day", "week"]);

export async function getTrending(
  window: TrendingWindow,
): Promise<MovieSummary[]> {
  const validWindow = TrendingWindowSchema.parse(window);
  const ctx = {
    path: `/trending/movie/${validWindow}`,
    route: `trending_${validWindow}`,
  };

  // tmdbFetch logs its own failures.
  const result = await tmdbFetch({ ...ctx, params: { language: "en-US" } });

  try {
    if (!result.found) {
      throw new TmdbUpstreamError(
        404,
        "endpoint_not_found",
        "Trending endpoint not found",
      );
    }
    return parseTrendingBody(result.body, ctx);
  } catch (error) {
    logTmdbError(error, ctx);
    throw error;
  }
}

/**
 * One request: detail + videos + credits + watch/providers (DESIGN.md §2).
 * Returns null for a non-canonical id (D7: 404 without calling TMDB) or a
 * TMDB 404. Upstream failures throw (error.tsx; ISR keeps the last good page).
 * Wrapped in React `cache()` so generateMetadata and the page share one call.
 */
export const getMovie = cache(
  async (rawId: string): Promise<MovieDetail | null> => {
    const id = MovieIdSchema.safeParse(rawId);
    if (!id.success) return null;

    const ctx = { path: `/movie/${id.data}`, route: "movie_detail" };
    const result = await tmdbFetch({
      ...ctx,
      params: {
        append_to_response: "videos,credits,watch/providers,reviews",
        language: "en-US",
        include_video_language: "en",
      },
    });
    if (!result.found) return null;

    try {
      return parseMovieBody(result.body, ctx);
    } catch (error) {
      logTmdbError(error, ctx);
      throw error;
    }
  },
);
