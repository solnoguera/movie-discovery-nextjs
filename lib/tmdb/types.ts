// Domain types. Components only know these, never raw TMDB shapes
// (DESIGN.md §3).

export type Rating = { average: number; count: number };

export type MovieSummary = {
  id: number;
  title: string;
  year: number | null;
  releaseDate: string | null;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  /** null when there are no votes: the UI never shows "0.0". */
  rating: Rating | null;
};

export type TrendingWindow = "day" | "week";
