import { describe, expect, it, vi } from "vitest";
import { ctx, listItem } from "@/test/fixtures";
import { TmdbUpstreamError } from "./classify";
import { tmdbImageUrl } from "./images";
import { parseSearchBody, parseTrendingBody, TRENDING_LIMIT } from "./trending";

describe("parseTrendingBody (DESIGN §4: partial failures, never cache a broken grid)", () => {
  it("maps a valid list to domain summaries", () => {
    const [movie] = parseTrendingBody({ results: [listItem(1)] }, ctx);
    expect(movie).toEqual({
      id: 1,
      title: "Movie 1",
      year: 2020,
      releaseDate: "2020-05-01",
      overview: "An overview.",
      posterUrl: tmdbImageUrl("/p1.jpg"),
      backdropUrl: tmdbImageUrl("/b1.jpg"),
      rating: { average: 7.5, count: 100 },
      rank: 1,
    });
  });

  it("drops a broken item and logs tmdb_item_dropped with its id", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const movies = parseTrendingBody(
      { results: [listItem(1), { id: 2, title: "" }, listItem(3)] },
      ctx,
    );
    expect(movies.map((m) => m.id)).toEqual([1, 3]);
    expect(JSON.parse(warn.mock.calls[0][0])).toMatchObject({
      event: "tmdb_item_dropped",
      id: 2,
    });
  });

  it("items present but none valid → throws no_valid_items (contract changed)", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() =>
      parseTrendingBody({ results: [{ id: "x" }, {}] }, ctx),
    ).toThrow(expect.objectContaining({ reason: "no_valid_items" }));
  });

  it("a truly empty list → empty, no error (empty state)", () => {
    expect(parseTrendingBody({ results: [] }, ctx)).toEqual([]);
  });

  it("an unexpected envelope → throws unexpected_shape", () => {
    expect(() => parseTrendingBody({ items: [] }, ctx)).toThrow(
      TmdbUpstreamError,
    );
  });

  it("dedupes by id and caps at 20 (hero + grid #2–#20, D12)", () => {
    const results = [
      listItem(1),
      listItem(1),
      ...Array.from({ length: 30 }, (_, i) => listItem(i + 2)),
    ];
    const movies = parseTrendingBody({ results }, ctx);
    expect(movies).toHaveLength(TRENDING_LIMIT);
    expect(new Set(movies.map((m) => m.id)).size).toBe(TRENDING_LIMIT);
  });

  it("rank is TMDB's position, kept when an earlier item is dropped", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const movies = parseTrendingBody(
      { results: [listItem(1), { id: 2 }, listItem(3)] },
      ctx,
    );
    expect(movies.map((m) => m.rank)).toEqual([1, 3]);
  });

  it("no votes → rating null, empty date → year null (DESIGN §3 data contract)", () => {
    const [movie] = parseTrendingBody(
      { results: [listItem(1, { vote_count: 0, release_date: "" })] },
      ctx,
    );
    expect(movie.rating).toBeNull();
    expect(movie.year).toBeNull();
  });
});

describe("parseSearchBody (D16): same list rules as trending, plus the total", () => {
  it("returns the movies and TMDB's total_results", () => {
    const { movies, totalResults } = parseSearchBody(
      { results: [listItem(1), listItem(2)], total_results: 412 },
      ctx,
    );
    expect(movies.map((m) => m.id)).toEqual([1, 2]);
    expect(totalResults).toBe(412);
  });

  it('no results → empty list, total 0 ("No movies found")', () => {
    expect(parseSearchBody({ results: [], total_results: 0 }, ctx)).toEqual({
      movies: [],
      totalResults: 0,
    });
  });

  it('items present but none valid → throws (inline "Search is unavailable", not a false "No movies found")', () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() =>
      parseSearchBody({ results: [{ id: "x" }], total_results: 1 }, ctx),
    ).toThrow(expect.objectContaining({ reason: "no_valid_items" }));
  });
});
