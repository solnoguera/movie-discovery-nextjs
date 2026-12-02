// Pure orchestration for the "most recent reviews" second request (DESIGN.md
// §2, D15). TMDB returns reviews oldest-first, 20 per page, and
// append_to_response only includes page 1. The fetcher is injected, so this
// module has no server-only/env dependency and is unit-testable.
import { z } from "zod";
import { REVIEWS_SHOWN } from "./reviews";

export const REVIEWS_PAGE_SIZE = 20;
/** TMDB rejects page numbers above 500 on paginated endpoints. */
export const TMDB_MAX_PAGE = 500;

const PagingSchema = z.object({
  results: z.array(z.unknown()),
  total_results: z.number().int().nonnegative(),
  total_pages: z.number().int().nonnegative(),
});
const PageSchema = z.object({ results: z.array(z.unknown()) });

/**
 * Pages to fetch: ≤ 1 page (or beyond TMDB's cap) → none. Otherwise the last
 * page; if it holds fewer than 3 reviews, also the one before it, unless that
 * is page 1 (already in the main response).
 */
export function latestReviewPages(
  totalResults: number,
  totalPages: number,
): number[] {
  if (totalPages <= 1 || totalPages > TMDB_MAX_PAGE) return [];
  const onLastPage = Math.min(
    REVIEWS_PAGE_SIZE,
    Math.max(0, totalResults - REVIEWS_PAGE_SIZE * (totalPages - 1)),
  );
  if (onLastPage >= REVIEWS_SHOWN) return [totalPages];
  const previous = totalPages - 1;
  return previous === 1 ? [totalPages] : [previous, totalPages];
}

/**
 * Returns the reviews block with the latest page(s) merged in. Page 1 is
 * always kept in the pool: parseReviews sorts newest-first and takes 3, so
 * page-1 reviews only show when the newer pages can't fill the slots (empty,
 * invalid or shorter than the counts predicted). A secondary block must never
 * take the page down: on any failure or unexpected shape, onFail is called and
 * the original page-1 block is returned unchanged.
 */
export async function withLatestReviews(
  block: unknown,
  fetchPage: (page: number) => Promise<unknown>,
  onFail: (page: number | null) => void,
): Promise<unknown> {
  const paging = PagingSchema.safeParse(block);
  if (!paging.success) return block; // parseReviews handles/logs invalid blocks
  const pages = latestReviewPages(
    paging.data.total_results,
    paging.data.total_pages,
  );
  if (pages.length === 0) return block;

  let current: number | null = null;
  try {
    const bodies = await Promise.all(
      pages.map(async (page) => {
        try {
          return { page, body: await fetchPage(page) };
        } catch (error) {
          current = page;
          throw error;
        }
      }),
    );
    const latest = bodies.flatMap(({ page, body }) => {
      const parsed = PageSchema.safeParse(body);
      if (!parsed.success) {
        current = page;
        throw new Error("unexpected reviews page shape");
      }
      return parsed.data.results;
    });
    return { ...paging.data, results: [...paging.data.results, ...latest] };
  } catch {
    onFail(current);
    return block;
  }
}
