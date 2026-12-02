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
