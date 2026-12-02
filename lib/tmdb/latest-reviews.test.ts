import { describe, expect, it, vi } from "vitest";
import { latestReviewPages, withLatestReviews } from "./latest-reviews";
import { parseReviews } from "./reviews";

const review = (id: string, created_at: string) => ({
  id,
  author: id,
  author_details: { name: null, username: id, avatar_path: null, rating: null },
  content: `Review ${id}`,
  created_at,
  url: `https://www.themoviedb.org/review/${id}`,
});
const year = (y: number, n: number) =>
  review(`${y}-${n}`, `${y}-01-${String(n + 1).padStart(2, "0")}T00:00:00Z`);
const page1 = (total_results: number, total_pages: number) => ({
  results: Array.from({ length: Math.min(20, total_results) }, (_, i) =>
    year(2019, i),
  ),
  total_results,
  total_pages,
});

describe("latestReviewPages (DESIGN §2: second request only when > 20 reviews)", () => {
  it.each([
    [13, 1, { fetch: [], keepFirstPage: true }],
    [60, 3, { fetch: [3], keepFirstPage: false }], // last page has 20
    [41, 3, { fetch: [2, 3], keepFirstPage: false }], // last page has 1 → also the one before
    [22, 2, { fetch: [2], keepFirstPage: true }], // last page has 2, previous is page 1 (already here)
  ])("%i reviews / %i pages → %j", (total, pages, plan) => {
    expect(latestReviewPages(total, pages)).toEqual(plan);
  });
});

describe("withLatestReviews (D15: most recent reviews, never takes the page down)", () => {
  it("≤ 20 reviews: no second request", async () => {
    const fetchPage = vi.fn();
    const block = page1(13, 1);
    expect(await withLatestReviews(block, fetchPage, vi.fn())).toBe(block);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it("> 20 with a full last page: fetches only the last page, shows 2026 reviews", async () => {
    const fetchPage = vi.fn(async () => ({
      results: Array.from({ length: 20 }, (_, i) => year(2026, i)),
    }));
    const block = await withLatestReviews(page1(60, 3), fetchPage, vi.fn());
    expect(fetchPage).toHaveBeenCalledExactlyOnceWith(3);
    const items = parseReviews(block, 1, vi.fn()).items;
    expect(items.every((r) => r.createdAt.startsWith("2026"))).toBe(true);
    expect(parseReviews(block, 1, vi.fn()).total).toBe(60);
  });

  it("> 20 with < 3 on the last page: fetches the last two pages in parallel", async () => {
    const fetchPage = vi.fn(async (page: number) =>
      page === 3
        ? { results: [year(2026, 0)] }
        : { results: Array.from({ length: 20 }, (_, i) => year(2025, i)) },
    );
    const block = await withLatestReviews(page1(41, 3), fetchPage, vi.fn());
    expect(fetchPage.mock.calls.map(([p]) => p).sort()).toEqual([2, 3]);
    const ids = parseReviews(block, 1, vi.fn()).items.map((r) => r.id);
    expect(ids[0]).toBe("2026-0");
    expect(ids.slice(1).every((id) => id.startsWith("2025"))).toBe(true);
  });

  it("> 20 with < 3 on page 2: reuses page 1 instead of fetching it", async () => {
    const fetchPage = vi.fn(async () => ({
      results: [year(2026, 0), year(2026, 1)],
    }));
    const block = await withLatestReviews(page1(22, 2), fetchPage, vi.fn());
    expect(fetchPage).toHaveBeenCalledExactlyOnceWith(2);
    expect(parseReviews(block, 1, vi.fn()).items.map((r) => r.id)).toEqual([
      "2026-1",
      "2026-0",
      "2019-19",
    ]);
  });

  it.each([
    ["rejects", () => Promise.reject(new Error("TMDB 503"))],
    ["returns an unexpected shape", async () => ({ nope: true })],
  ])(
    "secondary request %s → onFail, page 1 reviews kept, no throw",
    async (_, impl) => {
      const onFail = vi.fn();
      const original = page1(60, 3);
      const block = await withLatestReviews(original, vi.fn(impl), onFail);
      expect(onFail).toHaveBeenCalledOnce();
      expect(block).toBe(original);
      expect(
        parseReviews(block, 1, vi.fn()).items.every((r) =>
          r.createdAt.startsWith("2019"),
        ),
      ).toBe(true);
    },
  );
});
