// Pure: raw detail body → MovieDetail (DESIGN.md §3–§4). No `server-only`, no
// env. Only a missing id/title throws; each sub-block degrades to empty.
import { TmdbUpstreamError } from "./classify";
import { tmdbImageUrl } from "./images";
import { logWarn, type LogContext } from "./log";
import { toRating, toReleaseDate, toYear } from "./mappers";
import {
  CastMemberSchema,
  CreditsEnvelopeSchema,
  CrewMemberSchema,
  MovieDetailRootSchema,
  ResultsEnvelopeSchema,
  VideoSchema,
  type RawVideo,
} from "./schemas";
import { pickTrailer } from "./trailer";
import type { CastMember, MovieDetail } from "./types";

/** Top-billed cast shown on the page. */
export const CAST_LIMIT = 12;

export function parseMovieBody(body: unknown, ctx: LogContext): MovieDetail {
  const root = MovieDetailRootSchema.safeParse(body);
  if (!root.success) {
    throw new TmdbUpstreamError(
      200,
      "unexpected_shape",
      "Movie detail without a valid id/title",
    );
  }
  const raw = root.data;
  const warn = (block: string) =>
    logWarn("tmdb_subblock_dropped", { id: raw.id, block, ...ctx });

  const releaseDate = toReleaseDate(raw.release_date);
  const videos = parseVideos(raw.videos, () => warn("videos"));
  const { cast, directors } = parseCredits(raw.credits, () => warn("credits"));
  const originalTitle = raw.original_title?.trim();

  return {
    id: raw.id,
    title: raw.title,
    originalTitle:
      originalTitle && originalTitle !== raw.title ? originalTitle : null,
    tagline: raw.tagline?.trim() || null,
    overview: raw.overview?.trim() ?? "",
    year: toYear(releaseDate),
    releaseDate,
    runtimeMinutes: raw.runtime && raw.runtime > 0 ? raw.runtime : null,
    rating: toRating(raw.vote_average, raw.vote_count),
    genres: raw.genres?.map((g) => g.name) ?? [],
    posterUrl: tmdbImageUrl(raw.poster_path),
    backdropUrl: tmdbImageUrl(raw.backdrop_path),
    directors,
    cast,
    trailer: pickTrailer(videos, releaseDate),
  };
}

// Absent block → empty, silently. Invalid envelope → empty + one warning.
// Invalid items inside are dropped: one bad entry shouldn't hide the rest.

function parseVideos(block: unknown, onInvalid: () => void): RawVideo[] {
  if (block === undefined) return [];
  const envelope = ResultsEnvelopeSchema.safeParse(block);
  if (!envelope.success) {
    onInvalid();
    return [];
  }
  return envelope.data.results.flatMap((x) => {
    const r = VideoSchema.safeParse(x);
    return r.success ? [r.data] : [];
  });
}

function parseCredits(
  block: unknown,
  onInvalid: () => void,
): { cast: CastMember[]; directors: string[] } {
  if (block === undefined) return { cast: [], directors: [] };
  const envelope = CreditsEnvelopeSchema.safeParse(block);
  if (!envelope.success) {
    onInvalid();
    return { cast: [], directors: [] };
  }

  const cast = envelope.data.cast
    .flatMap((x) => {
      const r = CastMemberSchema.safeParse(x);
      return r.success ? [r.data] : [];
    })
    .sort((a, b) => a.order - b.order)
    .slice(0, CAST_LIMIT)
    .map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character?.trim() || null,
      profileUrl: tmdbImageUrl(c.profile_path),
    }));

  const directors = [
    ...new Set(
      envelope.data.crew.flatMap((x) => {
        const r = CrewMemberSchema.safeParse(x);
        return r.success && r.data.job === "Director" ? [r.data.name] : [];
      }),
    ),
  ];

  return { cast, directors };
}
