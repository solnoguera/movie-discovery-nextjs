// Pure: reviews sub-block → domain (DESIGN.md §7, block 6b). Content is plain
// text: markdown stripped, rendered by React (escaped), no markdown library.
import {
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

/** TMDB sometimes sends an external avatar as "/https://secure.gravatar.com/…". */
export function toAvatar(avatarPath: string | null | undefined): ReviewAvatar {
  if (!avatarPath) return null;
  if (/^\/https?:\/\//i.test(avatarPath)) {
    const url = safeHttpsUrl(avatarPath.slice(1));
    return url ? { kind: "external", url } : null;
  }
  const url = tmdbImageUrl(avatarPath);
  return url ? { kind: "tmdb", url } : null;
}

export function parseReviews(
  block: unknown,
  movieId: number,
  onInvalid: () => void,
): Reviews {
  const allUrl = `https://www.themoviedb.org/movie/${movieId}/reviews`;
  const empty: Reviews = { items: [], total: 0, allUrl };
  if (block === undefined || block === null) return empty;

  const envelope = ReviewsEnvelopeSchema.safeParse(block);
  if (!envelope.success) {
    onInvalid();
    return empty;
  }

  const valid = validItems(envelope.data.results, ReviewSchema, onInvalid);
  const items: Review[] = valid
    .map((r) => ({ r, ms: Date.parse(r.created_at) }))
    // Most recent first; invalid dates last (TMDB returns oldest first).
    .sort((a, b) =>
      Number.isNaN(b.ms) ? -1 : Number.isNaN(a.ms) ? 1 : b.ms - a.ms,
    )
    .slice(0, REVIEWS_SHOWN)
    .map(({ r }) => {
      const { text, truncated } = truncateAtWord(
        stripMarkdown(r.content),
        EXCERPT_LENGTH,
      );
      const rating = r.author_details.rating;
      return {
        id: r.id,
        author: r.author_details.name?.trim() || r.author,
        avatar: toAvatar(r.author_details.avatar_path),
        rating: rating != null && rating > 0 ? rating : null,
        date: formatDate(r.created_at),
        excerpt: text,
        truncated,
        url: safeHttpsUrl(r.url),
      };
    });

  return {
    items,
    total: Math.max(envelope.data.total_results, valid.length),
    allUrl,
  };
}
