// zod schemas for raw TMDB responses: only the fields we use (DESIGN.md §3).
// TMDB traps: "" dates, null paths, 0 runtimes; normalized in mappers.ts.
import { z } from "zod";

/** List envelope. Items stay `unknown` and are validated one by one. */
export const ListResponseSchema = z.object({
  results: z.array(z.unknown()),
});

export const MovieListItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1),
  overview: z.string().nullish(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  release_date: z.string().nullish(),
  vote_average: z.number().nullish(),
  vote_count: z.number().int().nonnegative().nullish(),
});

export type RawMovieListItem = z.infer<typeof MovieListItemSchema>;

/** D7: regex on the raw param first (canonical: no leading zeros, no decimals,
 *  ≤ 8 digits), then conversion to number. Anything else is a 404 without
 *  calling TMDB. (The 404 itself is still cached per path by ISR: see D7.) */
export const MOVIE_ID_PATTERN = /^[1-9]\d{0,7}$/;
export const MovieIdSchema = z
  .string()
  .regex(MOVIE_ID_PATTERN)
  .transform(Number);

/** Detail root: only id and title are required; if they fail, the detail throws.
 *  Root-level extras degrade to empty instead of failing the page. */
export const MovieDetailRootSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1),
  original_title: z.string().nullish().catch(null),
  tagline: z.string().nullish().catch(null),
  overview: z.string().nullish().catch(null),
  poster_path: z.string().nullish().catch(null),
  backdrop_path: z.string().nullish().catch(null),
  release_date: z.string().nullish().catch(null),
  runtime: z.number().nullish().catch(null),
  vote_average: z.number().nullish().catch(null),
  vote_count: z.number().int().nonnegative().nullish().catch(null),
  original_language: z.string().nullish().catch(null),
  // Validated in movie.ts: one bad genre shouldn't hide the rest, and a
  // non-array block is logged like the other sub-blocks.
  genres: z.unknown(),
  // append_to_response sub-blocks: validated separately in movie.ts.
  videos: z.unknown(),
  credits: z.unknown(),
});

/** Sub-blocks: each parsed separately; an invalid envelope becomes empty,
 *  invalid items inside are dropped. */
export const ResultsEnvelopeSchema = z.object({
  results: z.array(z.unknown()),
});
export const CreditsEnvelopeSchema = z.object({
  cast: z.array(z.unknown()),
  crew: z.array(z.unknown()),
});

export const VideoSchema = z.object({
  key: z.string(),
  site: z.string(),
  type: z.string(),
  name: z.string().catch(""),
  official: z.boolean().catch(false),
  published_at: z.string().nullish().catch(null),
});

export const GenreSchema = z.object({ name: z.string().trim().min(1) });

export const CastMemberSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  character: z.string().nullish().catch(null),
  profile_path: z.string().nullish().catch(null),
  order: z.number().catch(Number.MAX_SAFE_INTEGER),
});

export const CrewMemberSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  job: z.string().nullish().catch(null),
});

export type RawVideo = z.infer<typeof VideoSchema>;
