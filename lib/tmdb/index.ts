// Public, procedure-shaped API for pages: validated input, typed domain output.
import "server-only";
import { z } from "zod";
import { tmdbFetch } from "./client";
import { TmdbUpstreamError } from "./classify";
import { logTmdbError } from "./log";
import { parseTrendingBody } from "./trending";
import type { MovieSummary, TrendingWindow } from "./types";

export type { MovieSummary, TrendingWindow } from "./types";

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
