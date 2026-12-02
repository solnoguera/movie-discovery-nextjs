// Pure: reviews sub-block → domain (D15). Content is plain text: markdown
// stripped, rendered by React (escaped), no markdown library.
import {
  EXCERPT_SOURCE_LIMIT,
  formatDate,
  safeHttpsUrl,
  stripMarkdown,
  truncateAtWord,
} from "@/lib/text";
import { tmdbImageUrl } from "./images";
import { ReviewSchema, ReviewsEnvelopeSchema } from "./schemas";
import type { Review, ReviewAvatar, Reviews } from "./types";
import { validItems } from "./validate";

export const REVIEWS_SHOWN = 3;
export const EXCERPT_LENGTH = 300;

// External avatars are loaded by every visitor's browser (unoptimized), so
// only Gravatar is allowed: any other host could act as a tracking pixel.
const AVATAR_HOSTS = new Set([
  "secure.gravatar.com",
  "www.gravatar.com",
  "gravatar.com",
]);

/** TMDB sometimes sends an external avatar as "/https://secure.gravatar.com/…". */
export function toAvatar(avatarPath: string | null | undefined): ReviewAvatar {
  if (!avatarPath) return null;
  if (/^\/https?:\/\//i.test(avatarPath)) {
    const url = safeHttpsUrl(avatarPath.slice(1));
    return url && AVATAR_HOSTS.has(new URL(url).hostname)
      ? { kind: "external", url }
      : null;
  }
  const url = tmdbImageUrl(avatarPath);
  return url ? { kind: "tmdb", url } : null;
}

/** Most recent first; invalid dates last. Consistent for every pair. */
function byNewest(a: { ms: number }, b: { ms: number }): number {
  const an = Number.isNaN(a.ms);
  const bn = Number.isNaN(b.ms);
  if (an || bn) return Number(an) - Number(bn);
  return b.ms - a.ms;
}

/** Plain-text excerpt, or "" if nothing readable is left (markup-only). */
function excerptOf(content: string): string {
  const source = Array.from(content).slice(0, EXCERPT_SOURCE_LIMIT).join("");
  const { text } = truncateAtWord(stripMarkdown(source), EXCERPT_LENGTH);
  return /[\p{L}\p{N}]/u.test(text) ? text : "";
}

export function parseReviews(
  block: unknown,
  movieId: number,
  onInvalid: () => void,
): Reviews {
  const allUrl = `https://www.themoviedb.org/movie/${movieId}/reviews`;
  const empty: Reviews = { items: [], total: 0, allUrl };
  if (block === undefined) return empty; // absence is logged by parseMovieBody

  const envelope = ReviewsEnvelopeSchema.safeParse(block);
  if (!envelope.success) {
    onInvalid();
    return empty;
  }

  const valid = validItems(envelope.data.results, ReviewSchema, onInvalid);
  const items: Review[] = valid
    .map((r) => ({
      r,
      ms: Date.parse(r.created_at),
      excerpt: excerptOf(r.content),
    }))
    .filter(({ excerpt }) => excerpt.length > 0) // no empty cards; still counted in total
    .sort(byNewest) // TMDB returns oldest first
    .slice(0, REVIEWS_SHOWN)
    .map(({ r, excerpt }) => {
      const rating = r.author_details.rating;
      return {
        id: r.id,
        author: r.author_details.name?.trim() || r.author,
        avatar: toAvatar(r.author_details.avatar_path),
        rating: rating != null && rating > 0 ? rating : null,
        createdAt: r.created_at,
        date: formatDate(r.created_at),
        excerpt,
        url: safeHttpsUrl(r.url),
      };
    });

  return {
    items,
    total: Math.max(envelope.data.total_results, valid.length),
    allUrl,
  };
}
