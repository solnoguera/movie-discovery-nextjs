import { beforeEach, describe, expect, it, vi } from "vitest";
import { detailBody } from "@/test/fixtures";

// index.ts is server-only and reaches TMDB through ./client; both are mocked
// so the reviews second-request wiring is testable without network or env.
vi.mock("server-only", () => ({}));
const tmdbFetch = vi.fn();
vi.mock("./client", () => ({
  tmdbFetch: (...args: unknown[]) => tmdbFetch(...args),
}));

const { getMovie } = await import("./index");
const { TmdbUpstreamError } = await import("./classify");

const review = (id: string, created_at: string) => ({
  id,
  author: id,
  author_details: { name: null, username: id, avatar_path: null, rating: null },
  content: `Review ${id}`,
  created_at,
  url: `https://www.themoviedb.org/review/${id}`,
});
const oldReviews = {
  results: [review("old", "2019-05-01T00:00:00Z")],
  total_results: 60,
  total_pages: 3,
};

beforeEach(() => tmdbFetch.mockReset());

describe("getMovie (DESIGN §2): reviews second request wiring", () => {
  it("> 20 reviews: requests the last page with a short timeout and shows it", async () => {
    tmdbFetch
      .mockResolvedValueOnce({
        found: true,
        body: detailBody({ reviews: oldReviews }),
      })
      .mockResolvedValueOnce({
        found: true,
        body: { results: [review("new", "2026-10-12T00:00:00Z")] },
      });
    const movie = await getMovie("550");
    expect(tmdbFetch).toHaveBeenCalledTimes(2);
    expect(tmdbFetch.mock.calls[1][0]).toMatchObject({
      path: "/movie/550/reviews",
      params: { page: "3" },
      route: "movie_reviews",
      page: 3,
      timeoutMs: 3000,
    });
    expect(movie?.reviews.items[0].id).toBe("new");
  });

  it("secondary 404 or failure → page-1 reviews, logged with the page, no throw", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    tmdbFetch
      .mockResolvedValueOnce({
        found: true,
        body: detailBody({ id: 551, reviews: oldReviews }),
      })
      .mockResolvedValueOnce({ found: false });
    const movie = await getMovie("551");
    expect(movie?.reviews.items.map((r) => r.id)).toEqual(["old"]);
    expect(JSON.parse(warn.mock.calls.at(-1)![0])).toMatchObject({
      event: "tmdb_subblock_dropped",
      block: "reviews",
      reason: "reviews_latest_failed",
      page: 3,
    });
  });

  it("≤ 20 reviews or no reviews key: a single request", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    tmdbFetch.mockResolvedValueOnce({ found: true, body: detailBody() });
    await getMovie("552");
    const body: Record<string, unknown> = detailBody({ id: 553 });
    delete body.reviews;
    tmdbFetch.mockResolvedValueOnce({ found: true, body });
    await getMovie("553");
    expect(tmdbFetch).toHaveBeenCalledTimes(2); // one per movie
  });

  it("a body whose id doesn't match the request: no extra requests spent", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    tmdbFetch.mockResolvedValueOnce({
      found: true,
      body: detailBody({ id: 999, reviews: oldReviews }),
    });
    await getMovie("555");
    expect(tmdbFetch).toHaveBeenCalledTimes(1);
  });

  it("a main-request failure still throws (the page must not be cached broken)", async () => {
    tmdbFetch.mockRejectedValueOnce(
      new TmdbUpstreamError(503, "http_error", "TMDB responded with 503"),
    );
    await expect(getMovie("554")).rejects.toThrow(TmdbUpstreamError);
  });
});

describe("searchMovies (D16): first page, never cached", () => {
  it("normalizes the query for TMDB and requests it with cache: no-store", async () => {
    tmdbFetch.mockResolvedValueOnce({
      found: true,
      body: { results: [], total_results: 0 },
    });
    const { searchMovies } = await import("./index");
    await searchMovies("  Fight Club ");
    expect(tmdbFetch.mock.calls[0][0]).toMatchObject({
      path: "/search/movie",
      params: { query: "fight club", page: "1", include_adult: "false" },
      init: { cache: "no-store" },
    });
  });

  it("a TMDB failure throws (SearchResults shows it inline)", async () => {
    tmdbFetch.mockRejectedValueOnce(
      new TmdbUpstreamError(503, "http_error", "TMDB responded with 503"),
    );
    const { searchMovies } = await import("./index");
    await expect(searchMovies("fight club")).rejects.toThrow(TmdbUpstreamError);
  });
});
