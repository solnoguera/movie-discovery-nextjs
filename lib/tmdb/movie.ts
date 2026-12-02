// Pure: raw detail body → MovieDetail (DESIGN.md §3–§4). No `server-only`, no
// env. Only a missing id/title throws; each sub-block degrades to empty.
import type { z } from "zod";
import { TmdbUpstreamError } from "./classify";
import { tmdbImageUrl } from "./images";
import { logWarn, type LogContext } from "./log";
import { toMovieSummary, toRating, toReleaseDate, toYear } from "./mappers";
import {
  CastMemberSchema,
  CreditsEnvelopeSchema,
  CrewMemberSchema,
  GenreSchema,
  MovieListItemSchema,
  MovieDetailRootSchema,
  ResultsEnvelopeSchema,
  VideoSchema,
  type RawVideo,
} from "./schemas";
import { parseUsProviders } from "./providers";
import { parseReviews } from "./reviews";
import { pickTrailer } from "./trailer";
import { validItems } from "./validate";
import type { CastMember, MovieDetail, MovieSummary } from "./types";

const APPENDED_BLOCKS = [
  "videos",
  "credits",
  "watch/providers",
  "reviews",
  "recommendations",
] as const;

/** "More like this" grid size (two rows of 6 on desktop). */
export const RECOMMENDATIONS_LIMIT = 12;

/** Top-billed cast shown on the page. */
export const CAST_LIMIT = 12;

const ISO_639_1 = /^[a-z]{2}$/;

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
  const warn = (block: string, reason = "invalid") =>
    logWarn("tmdb_subblock_dropped", { id: raw.id, block, reason, ...ctx });

  // Blocks we always request via append_to_response: if one is missing, the
  // request or the contract broke. Degrade to empty, but say so in the logs.
  for (const block of APPENDED_BLOCKS) {
    if (raw[block] === undefined) warn(block, "absent");
  }

  const releaseDate = toReleaseDate(raw.release_date);
  const videos = parseVideos(raw.videos, () => warn("videos"));
  const { cast, directors } = parseCredits(raw.credits, warn);
  const genres = parseGenres(raw.genres, () => warn("genres"));
  const originalTitle = raw.original_title?.trim();
  const isDifferentTitle = Boolean(
    originalTitle && originalTitle !== raw.title,
  );

  return {
    id: raw.id,
    title: raw.title,
    originalTitle: isDifferentTitle ? (originalTitle ?? null) : null,
    originalLanguage:
      isDifferentTitle &&
      raw.original_language &&
      ISO_639_1.test(raw.original_language)
        ? raw.original_language
        : null,
    tagline: raw.tagline?.trim() || null,
    overview: raw.overview?.trim() ?? "",
    year: toYear(releaseDate),
    releaseDate,
    runtimeMinutes: raw.runtime && raw.runtime > 0 ? raw.runtime : null,
    rating: toRating(raw.vote_average, raw.vote_count),
    genres,
    posterUrl: tmdbImageUrl(raw.poster_path),
    backdropUrl: tmdbImageUrl(raw.backdrop_path),
    directors,
    cast,
    trailer: pickTrailer(videos, releaseDate),
    watchProviders: parseUsProviders(raw["watch/providers"], () =>
      warn("watch/providers"),
    ),
    reviews: parseReviews(raw.reviews, raw.id, () => warn("reviews")),
    recommendations: parseRecommendations(raw.recommendations, raw.id, () =>
      warn("recommendations"),
    ),
  };
}

function parseGenres(block: unknown, onInvalid: () => void): string[] {
  if (block === undefined || block === null) return [];
  if (!Array.isArray(block)) {
    onInvalid();
    return [];
  }
  return validItems(block, GenreSchema, onInvalid).map((g) => g.name);
}

function parseVideos(block: unknown, onInvalid: () => void): RawVideo[] {
  if (block === undefined) return [];
  const envelope = ResultsEnvelopeSchema.safeParse(block);
  if (!envelope.success) {
    onInvalid();
    return [];
  }
  return validItems(envelope.data.results, VideoSchema, onInvalid);
}

function parseCredits(
  block: unknown,
  warn: (block: string) => void,
): { cast: CastMember[]; directors: string[] } {
  if (block === undefined) return { cast: [], directors: [] };
  const envelope = CreditsEnvelopeSchema.safeParse(block);
  if (!envelope.success) {
    warn("credits");
    return { cast: [], directors: [] };
  }

  // The same person can appear once per role: merge them so ids stay unique
  // (React keys) and every character is kept.
  const byPerson = new Map<
    number,
    z.infer<typeof CastMemberSchema> & { characters: string[] }
  >();
  for (const c of validItems(envelope.data.cast, CastMemberSchema, () =>
    warn("cast"),
  )) {
    const character = c.character?.trim();
    const existing = byPerson.get(c.id);
    if (existing) {
      if (character && !existing.characters.includes(character))
        existing.characters.push(character);
      existing.order = Math.min(existing.order, c.order);
    } else {
      byPerson.set(c.id, { ...c, characters: character ? [character] : [] });
    }
  }

  const cast = [...byPerson.values()]
    .sort((a, b) => a.order - b.order)
    .slice(0, CAST_LIMIT)
    .map((c) => ({
      id: c.id,
      name: c.name,
      character: c.characters.join(" / ") || null,
      profileUrl: tmdbImageUrl(c.profile_path),
    }));

  const crew = validItems(envelope.data.crew, CrewMemberSchema, () =>
    warn("crew"),
  );
  const directors = [
    ...new Set(crew.filter((c) => c.job === "Director").map((c) => c.name)),
  ];

  return { cast, directors };
}

/** TMDB recommendations as list items: same validation and mapping as the
 *  trending grid; deduped, never the movie itself, capped. Degrades to []
 *  like any sub-block (logged when invalid or when every item fails). */
function parseRecommendations(
  block: unknown,
  movieId: number,
  onInvalid: () => void,
): MovieSummary[] {
  if (block === undefined) return []; // absence is logged by parseMovieBody
  const envelope = ResultsEnvelopeSchema.safeParse(block);
  if (!envelope.success) {
    onInvalid();
    return [];
  }
  const seen = new Set<number>([movieId]);
  const movies: MovieSummary[] = [];
  for (const item of validItems(
    envelope.data.results,
    MovieListItemSchema,
    onInvalid,
  )) {
    if (movies.length === RECOMMENDATIONS_LIMIT) break;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    movies.push(toMovieSummary(item));
  }
  return movies;
}
