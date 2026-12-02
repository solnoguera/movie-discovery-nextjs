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
    [13, 1, []],
    [60, 3, [3]], // last page has 20
    [43, 3, [3]], // exactly 3 on the last page
    [41, 3, [2, 3]], // 1 on the last page → also the one before
    [22, 2, [2]], // 2 on page 2, previous is page 1 (already here)
    [0, 3, [2, 3]], // inconsistent totals: clamped to 0 on the last page
    [999_999, 50_000, []], // beyond TMDB's 500-page cap → don't fetch
  ])("%i reviews / %i pages → %j", (total, pages, expected) => {
    expect(latestReviewPages(total, pages)).toEqual(expected);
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

  it("> 20 with < 3 on page 2: page 1 (already here) fills the remaining slot", async () => {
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

  it("an empty or all-invalid last page doesn't wipe the reviews: page 1 fills the slots", async () => {
    for (const results of [[], [{ id: "x" }, { nope: true }]]) {
      const block = await withLatestReviews(
        page1(60, 3),
        vi.fn(async () => ({ results })),
        vi.fn(),
      );
      const items = parseReviews(block, 1, vi.fn()).items;
      expect(items).toHaveLength(3);
      expect(items.every((r) => r.createdAt.startsWith("2019"))).toBe(true);
    }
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
