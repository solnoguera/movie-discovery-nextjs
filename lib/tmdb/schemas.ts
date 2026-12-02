// zod schemas for raw TMDB responses: only the fields we use (DESIGN.md §3).
// TMDB traps: "" dates, null paths, 0 runtimes; normalized in mappers.ts.
import { z } from "zod";

/** List envelope. Items stay `unknown` and are validated one by one. */
export const ListResponseSchema = z.object({
  results: z.array(z.unknown()),
  total_results: z.number().int().nonnegative().optional().catch(undefined),
});

/** Search input (DESIGN.md §3): 1–100 characters after trim, counted in code
 *  points (so 乱 or an emoji is one); lowercased only when calling TMDB, the
 *  URL keeps what the user typed. No 2-char minimum: it didn't stop scripts
 *  and blocked real titles; the real protection is rate limiting. */
export const SearchQuerySchema = z
  .string()
  .trim()
  .min(1)
  .refine((s) => Array.from(s).length <= 100, "Too long")
  .transform((s) => s.toLowerCase());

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
  genres: z.unknown().optional(),
  // append_to_response sub-blocks: validated separately in movie.ts. Optional:
  // in zod 4 a bare z.unknown() key is required, and a missing block must
  // degrade to empty, not fail the whole detail.
  videos: z.unknown().optional(),
  credits: z.unknown().optional(),
  "watch/providers": z.unknown().optional(),
  reviews: z.unknown().optional(),
  recommendations: z.unknown().optional(),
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

/** watch/providers: only results.US is read; other regions are never parsed
 *  or passed on (DESIGN.md §5, shipped scope). */
export const WatchProvidersEnvelopeSchema = z.object({
  results: z.object({ US: z.unknown().optional() }),
});

// Groups validated in providers.ts so a non-array group is logged, not hidden.
export const UsWatchProvidersSchema = z.object({
  link: z.string().nullish().catch(null),
  flatrate: z.unknown().optional(),
  rent: z.unknown().optional(),
  buy: z.unknown().optional(),
  free: z.unknown().optional(),
  ads: z.unknown().optional(),
});

export const ProviderSchema = z.object({
  provider_name: z.string().trim().min(1),
  logo_path: z.string().nullish().catch(null),
  display_priority: z.number().catch(Number.MAX_SAFE_INTEGER),
});

export const ReviewsEnvelopeSchema = z.object({
  results: z.array(z.unknown()),
  total_results: z.number().int().nonnegative().catch(0),
});

export const ReviewSchema = z.object({
  id: z.string().min(1),
  author: z.string().trim().min(1),
  author_details: z
    .object({
      name: z.string().nullish().catch(null),
      username: z.string().nullish().catch(null),
      avatar_path: z.string().nullish().catch(null),
      rating: z.number().nullish().catch(null),
    })
    .catch({ name: null, username: null, avatar_path: null, rating: null }),
  content: z.string(),
  created_at: z.string(),
  url: z.string().nullish().catch(null),
});

export type RawVideo = z.infer<typeof VideoSchema>;
