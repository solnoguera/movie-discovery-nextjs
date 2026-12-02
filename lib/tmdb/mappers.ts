// Raw TMDB → domain (DESIGN.md §3). Pure: no `server-only`, no token.
import { tmdbImageUrl } from "./images";
import type { RawMovieListItem } from "./schemas";
import type { MovieSummary, Rating } from "./types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "" / malformed → null. */
export function toReleaseDate(raw: string | null | undefined): string | null {
  return raw && ISO_DATE.test(raw) ? raw : null;
}

export function toYear(releaseDate: string | null): number | null {
  return releaseDate ? Number(releaseDate.slice(0, 4)) : null;
}

/** vote_count 0 → null, so the UI shows "No ratings yet" instead of "0.0". */
export function toRating(
  average: number | null | undefined,
  count: number | null | undefined,
): Rating | null {
  if (!count || average == null) return null;
  return { average, count };
}

export function toMovieSummary(raw: RawMovieListItem): MovieSummary {
  const releaseDate = toReleaseDate(raw.release_date);
  return {
    id: raw.id,
    title: raw.title,
    year: toYear(releaseDate),
    releaseDate,
    overview: raw.overview?.trim() ?? "",
    posterUrl: tmdbImageUrl(raw.poster_path),
    backdropUrl: tmdbImageUrl(raw.backdrop_path),
    rating: toRating(raw.vote_average, raw.vote_count),
  };
}
