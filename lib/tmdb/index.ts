// Public, procedure-shaped API for pages: validated input, typed domain output.
import "server-only";
import { cache } from "react";
import { z } from "zod";
import { tmdbFetch } from "./client";
import { TmdbUpstreamError } from "./classify";
import { withLatestReviews } from "./latest-reviews";
import { logTmdbError, logWarn } from "./log";
import { parseMovieBody } from "./movie";
import { MovieIdSchema, SearchQuerySchema } from "./schemas";
import { parseSearchBody, parseTrendingBody, type MovieList } from "./trending";
import type { MovieDetail, MovieSummary, TrendingWindow } from "./types";

export type { MovieDetail, MovieSummary, TrendingWindow } from "./types";
export type { MovieList } from "./trending";
export { TmdbUpstreamError } from "./classify";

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
 * One request: detail + videos + credits + watch/providers + reviews, plus a
 * second one for the most recent reviews only when there are > 20 (DESIGN.md §2).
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
        append_to_response:
          "videos,credits,watch/providers,reviews,recommendations",
        language: "en-US",
        include_video_language: "en",
      },
    });
    if (!result.found) return null;

    // Second request only when there are > 20 reviews (TMDB returns them
    // oldest-first). With ISR it runs at most once per movie every 6 h.
    const body =
      typeof result.body === "object" &&
      result.body !== null &&
      "reviews" in result.body &&
      // Skip extra requests for a body parseMovieBody will reject anyway.
      "id" in result.body &&
      result.body.id === id.data
        ? {
            ...result.body,
            reviews: await withLatestReviews(
              result.body.reviews,
              (page) => fetchReviewsPage(id.data, page),
              (page) =>
                logWarn("tmdb_subblock_dropped", {
                  id: id.data,
                  block: "reviews",
                  reason: "reviews_latest_failed",
                  page,
                  ...ctx,
                }),
            ),
          }
        : result.body;

    try {
      return parseMovieBody(body, ctx);
    } catch (error) {
      logTmdbError(error, ctx);
      throw error;
    }
  },
);

async function fetchReviewsPage(
  movieId: number,
  page: number,
): Promise<unknown> {
  const result = await tmdbFetch({
    path: `/movie/${movieId}/reviews`,
    params: { language: "en-US", page: String(page) },
    route: "movie_reviews",
    page,
    // Best-effort: a slow secondary call mustn't double the wait on a first,
    // uncached visit (no loading.tsx on the detail).
    timeoutMs: 3000,
  });
  if (!result.found) {
    throw new TmdbUpstreamError(
      404,
      "endpoint_not_found",
      "Reviews page not found",
    );
  }
  return result.body;
}

/** Normalized TMDB query, or null when the input isn't searchable (empty or
 *  > 100 code points after trim): then the page shows a prompt and makes no
 *  request. */
export function toSearchQuery(raw: string): string | null {
  const parsed = SearchQuerySchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * Search (D16): first TMDB page only, never cached (`no-store`; the route is
 * dynamic anyway). Takes the query as typed and validates it once (lowercasing
 * can add code points, so the normalized form isn't re-validated). Upstream
 * failures throw; SearchResults shows them inline.
 */
export async function searchMovies(typed: string): Promise<MovieList> {
  const q = SearchQuerySchema.parse(typed);
  const ctx = { path: "/search/movie", route: "search" };
  const result = await tmdbFetch({
    ...ctx,
    params: { query: q, include_adult: "false", language: "en-US", page: "1" },
    init: { cache: "no-store" },
  });
  try {
    if (!result.found) {
      throw new TmdbUpstreamError(
        404,
        "endpoint_not_found",
        "Search endpoint not found",
      );
    }
    return parseSearchBody(result.body, ctx);
  } catch (error) {
    logTmdbError(error, ctx);
    throw error;
  }
}
