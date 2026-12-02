import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TmdbUpstreamError } from "@/lib/tmdb/classify";

const searchMovies = vi.fn();
vi.mock("@/lib/tmdb", () => ({
  searchMovies: (q: string) => searchMovies(q),
  TmdbUpstreamError,
}));

const { SearchResults, SEARCH_UNAVAILABLE } = await import("./SearchResults");

describe("SearchResults (D16): TMDB failures inline, not thrown (/search is never cached)", () => {
  it("a 429 renders the inline message and a Try again link to the same search", async () => {
    searchMovies.mockRejectedValueOnce(
      new TmdbUpstreamError(429, "http_error", "TMDB responded with 429"),
    );
    const html = renderToStaticMarkup(
      await SearchResults({ query: "fight club", typed: "Fight Club" }),
    );
    expect(html).toContain(SEARCH_UNAVAILABLE);
    expect(html).toContain('href="/search?q=Fight%20Club"');
    expect(html).toContain("Try again");
  });

  it("an unexpected error still throws (app/search/error.tsx)", async () => {
    searchMovies.mockRejectedValueOnce(new TypeError("bug"));
    await expect(SearchResults({ query: "x", typed: "x" })).rejects.toThrow(
      TypeError,
    );
  });
});
