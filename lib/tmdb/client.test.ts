import { afterEach, describe, expect, it, vi } from "vitest";

// client.ts is where the cache invariant is enforced at runtime (D10):
// server-only, env and fetch are mocked so it runs without network or token.
vi.mock("server-only", () => ({}));
vi.mock("./env", () => ({ env: { TMDB_READ_TOKEN: "test-token" } }));

const { tmdbFetch } = await import("./client");
const { TmdbUpstreamError } = await import("./classify");

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
const req = {
  path: "/trending/movie/day",
  params: { language: "en-US" },
  route: "trending_day",
};

describe("tmdbFetch (D10): an upstream failure is never returned as data", () => {
  it("200 → body; the token goes only in the Authorization header, never in the URL", async () => {
    fetchMock.mockResolvedValueOnce(json(200, { results: [] }));
    expect(await tmdbFetch(req)).toEqual({
      found: true,
      body: { results: [] },
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      "https://api.themoviedb.org/3/trending/movie/day?language=en-US",
    );
    expect(String(url)).not.toContain("test-token");
    expect(init.headers.Authorization).toBe("Bearer test-token");
  });

  it("404 → not found (no throw)", async () => {
    fetchMock.mockResolvedValueOnce(json(404, {}));
    expect(await tmdbFetch(req)).toEqual({ found: false });
  });

  it.each([500, 429, 401])(
    "%i → throws and logs one tmdb_error without the token",
    async (status) => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      fetchMock.mockResolvedValueOnce(json(status, {}));
      await expect(tmdbFetch(req)).rejects.toMatchObject({
        status,
        reason: "http_error",
      });
      expect(error).toHaveBeenCalledOnce();
      const line = error.mock.calls[0][0] as string;
      expect(JSON.parse(line)).toEqual({
        event: "tmdb_error",
        status,
        reason: "http_error",
        path: req.path,
        route: req.route,
      });
      expect(line).not.toContain("test-token");
    },
  );

  it("a 200 with a body that isn't JSON → throws invalid_json (never cached as data)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(
      new Response("<html>oops</html>", { status: 200 }),
    );
    await expect(tmdbFetch(req)).rejects.toMatchObject({
      reason: "invalid_json",
    });
  });

  it("network error and timeout → throw with their reasons", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(tmdbFetch(req)).rejects.toMatchObject({
      reason: "network_error",
      status: null,
    });
    fetchMock.mockRejectedValueOnce(
      new DOMException("timed out", "TimeoutError"),
    );
    await expect(tmdbFetch(req)).rejects.toBeInstanceOf(TmdbUpstreamError);
  });

  it("the reviews page number is logged in its own field", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(json(503, {}));
    await expect(
      tmdbFetch({ path: "/movie/1/reviews", route: "movie_reviews", page: 3 }),
    ).rejects.toThrow();
    expect(JSON.parse(error.mock.calls[0][0] as string)).toMatchObject({
      route: "movie_reviews",
      page: 3,
    });
  });
});
