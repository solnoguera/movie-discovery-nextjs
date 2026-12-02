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

export type TrailerType = "Trailer" | "Teaser";

export type Trailer = {
  youtubeKey: string;
  name: string;
  /** Drives the button label: "Watch teaser" when a Teaser is picked. */
  type: TrailerType;
};

export type CastMember = {
  id: number;
  name: string;
  character: string | null;
  profileUrl: string | null;
};

export type MovieDetail = MovieSummary & {
  /** Only set when it differs from `title` (shown as a subtitle). */
  originalTitle: string | null;
  /** ISO 639-1, for the `lang` attribute on the original title. */
  originalLanguage: string | null;
  tagline: string | null;
  /** 0 / null → null (hidden). */
  runtimeMinutes: number | null;
  genres: string[];
  directors: string[];
  cast: CastMember[];
  trailer: Trailer | null;
};
