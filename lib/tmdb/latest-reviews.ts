// Pure orchestration for the "most recent reviews" second request (DESIGN.md
// §2, D15). TMDB returns reviews oldest-first, 20 per page, and
// append_to_response only includes page 1. The fetcher is injected, so this
// module has no server-only/env dependency and is unit-testable.
import { z } from "zod";
import { REVIEWS_SHOWN } from "./reviews";

export const REVIEWS_PAGE_SIZE = 20;

const PagingSchema = z.object({
  results: z.array(z.unknown()),
  total_results: z.number().int().nonnegative(),
  total_pages: z.number().int().nonnegative(),
});
const PageSchema = z.object({ results: z.array(z.unknown()) });

export type ReviewPagePlan = { fetch: number[]; keepFirstPage: boolean };

/**
 * ≤ 1 page → nothing to fetch. Otherwise the last page; if it holds fewer
 * than 3 reviews, also the one before it, unless that's page 1 (already here).
 */
export function latestReviewPages(
  totalResults: number,
  totalPages: number,
): ReviewPagePlan {
  if (totalPages <= 1) return { fetch: [], keepFirstPage: true };
  const onLastPage = totalResults - REVIEWS_PAGE_SIZE * (totalPages - 1);
  if (onLastPage >= REVIEWS_SHOWN)
    return { fetch: [totalPages], keepFirstPage: false };
  const previous = totalPages - 1;
  return previous === 1
    ? { fetch: [totalPages], keepFirstPage: true }
    : { fetch: [previous, totalPages], keepFirstPage: false };
}

/**
 * Returns the reviews block with its results replaced by the most recent
 * page(s). A secondary block must never take the page down: if any request
 * fails or returns an unexpected shape, onFail is called and the original
 * page-1 block is returned unchanged.
 */
export async function withLatestReviews(
  block: unknown,
  fetchPage: (page: number) => Promise<unknown>,
  onFail: () => void,
): Promise<unknown> {
  const paging = PagingSchema.safeParse(block);
  if (!paging.success) return block; // parseReviews handles/logs invalid blocks
  const plan = latestReviewPages(
    paging.data.total_results,
    paging.data.total_pages,
  );
  if (plan.fetch.length === 0) return block;

  try {
    const pages = await Promise.all(plan.fetch.map((page) => fetchPage(page)));
    const latest = pages.flatMap((body) => {
      const page = PageSchema.safeParse(body);
      if (!page.success) throw new Error("unexpected reviews page shape");
      return page.data.results;
    });
    return {
      ...paging.data,
      results: plan.keepFirstPage
        ? [...paging.data.results, ...latest]
        : latest,
    };
  } catch {
    onFail();
    return block;
  }
}
