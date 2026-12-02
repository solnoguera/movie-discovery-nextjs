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
  /** 1-based position in TMDB's list (trending rank), kept even when earlier
   *  items were dropped as invalid. */
  rank?: number;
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

export type Provider = {
  name: string;
  logoUrl: string | null;
  displayPriority: number;
};

/** US only (DESIGN.md §5). null = no US data: "Not available to stream in the US." */
export type WatchProviders = {
  /** TMDB's options page for the movie ("See all options"). */
  link: string | null;
  stream: Provider[];
  free: Provider[];
  ads: Provider[];
  rent: Provider[];
  buy: Provider[];
};

export type ReviewAvatar = { kind: "tmdb" | "external"; url: string } | null;

export type Review = {
  id: string;
  author: string;
  /** TMDB image (via TmdbImage) or an external https URL (gravatar). */
  avatar: ReviewAvatar;
  /** null when the author didn't rate: hidden, never shown as 0. */
  rating: number | null;
  /** ISO timestamp, for <time dateTime>. */
  createdAt: string;
  /** "Oct 15, 2024", or null if created_at is invalid. */
  date: string | null;
  /** Plain text, markdown stripped, truncated at a word boundary. */
  excerpt: string;
  /** The review on TMDB ("Read more"), https only. */
  url: string | null;
};

export type Reviews = {
  items: Review[];
  total: number;
  /** TMDB's reviews page for the movie ("See all {total} reviews on TMDB"). */
  allUrl: string;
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
  watchProviders: WatchProviders | null;
  reviews: Reviews;
  /** "More like this": TMDB recommendations, hidden when empty. */
  recommendations: MovieSummary[];
};
