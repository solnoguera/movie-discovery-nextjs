import { describe, expect, it, vi } from "vitest";
import { ctx, detailBody } from "@/test/fixtures";
import { tmdbImageUrl } from "./images";
import { parseMovieBody } from "./movie";
import { parseReviews, REVIEWS_SHOWN, toAvatar } from "./reviews";

const review = (
  id: string,
  created_at: string,
  overrides: Record<string, unknown> = {},
) => ({
  id,
  author: `user-${id}`,
  author_details: {
    name: "",
    username: `user-${id}`,
    avatar_path: null,
    rating: 8,
  },
  content: `Review ${id}`,
  created_at,
  url: `https://www.themoviedb.org/review/${id}`,
  ...overrides,
});
const noop = () => {};

describe("parseReviews (6b): 3 most recent, plain text", () => {
  it("shows the 3 most recent by created_at (TMDB returns oldest first)", () => {
    const block = {
      results: [
        review("a", "2019-01-01T00:00:00Z"),
        review("b", "2024-10-15T00:00:00Z"),
        review("c", "2021-06-01T00:00:00Z"),
        review("d", "2026-01-01T00:00:00Z"),
      ],
      total_results: 4,
    };
    const reviews = parseReviews(block, 550, noop);
    expect(reviews.items.map((r) => r.id)).toEqual(["d", "b", "c"]);
    expect(reviews.items).toHaveLength(REVIEWS_SHOWN);
    expect(reviews.total).toBe(4);
    expect(reviews.allUrl).toBe("https://www.themoviedb.org/movie/550/reviews");
  });

  it("a long markdown review becomes a plain-text excerpt cut on a word, with …", () => {
    const content = `**Great** [film](https://x.test).\n\n\n${"word ".repeat(100)}`;
    const [item] = parseReviews(
      {
        results: [review("a", "2024-01-01T00:00:00Z", { content })],
        total_results: 1,
      },
      1,
      noop,
    ).items;
    expect(item.excerpt.startsWith("Great film. word word")).toBe(true);
    expect(item.excerpt.endsWith("word…")).toBe(true);
    expect(Array.from(item.excerpt).length).toBeLessThanOrEqual(301);
  });

  it("author_details.rating null → rating null (never shown as 0)", () => {
    const r = review("a", "2024-01-01T00:00:00Z", {
      author_details: {
        name: null,
        username: "u",
        avatar_path: null,
        rating: null,
      },
    });
    expect(
      parseReviews({ results: [r], total_results: 1 }, 1, noop).items[0].rating,
    ).toBeNull();
  });

  it('date in en-US ("Oct 15, 2024") and Read more URL validated as https', () => {
    const [ok] = parseReviews(
      { results: [review("a", "2024-10-15T09:00:00Z")], total_results: 1 },
      1,
      noop,
    ).items;
    expect(ok.date).toBe("Oct 15, 2024");
    expect(ok.url).toBe("https://www.themoviedb.org/review/a");
    const bad = review("b", "2024-10-15T09:00:00Z", {
      url: "javascript:alert(1)",
    });
    expect(
      parseReviews({ results: [bad], total_results: 1 }, 1, noop).items[0].url,
    ).toBeNull();
  });

  it("invalid created_at sorts last, consistently", () => {
    const block = {
      results: [
        review("bad1", "nope"),
        review("new", "2025-01-01T00:00:00Z"),
        review("bad2", "??"),
        review("old", "2020-01-01T00:00:00Z"),
      ],
      total_results: 4,
    };
    expect(parseReviews(block, 1, noop).items.map((r) => r.id)).toEqual([
      "new",
      "old",
      expect.stringMatching(/^bad/),
    ]);
  });

  it("empty or markup-only content is skipped (no empty cards) but still counted", () => {
    const block = {
      results: [
        review("empty", "2026-01-01T00:00:00Z", { content: "" }),
        review("stars", "2025-06-01T00:00:00Z", { content: "****" }),
        review("ok", "2020-01-01T00:00:00Z"),
      ],
      total_results: 3,
    };
    const reviews = parseReviews(block, 1, noop);
    expect(reviews.items.map((r) => r.id)).toEqual(["ok"]);
    expect(reviews.total).toBe(3);
  });

  it("total is never lower than the reviews actually received", () => {
    const block = {
      results: [
        review("a", "2024-01-01T00:00:00Z"),
        review("b", "2024-02-01T00:00:00Z"),
      ],
      total_results: 0,
    };
    expect(parseReviews(block, 1, noop).total).toBe(2);
  });

  it("exposes the ISO timestamp for <time dateTime>", () => {
    expect(
      parseReviews(
        { results: [review("a", "2024-10-15T09:00:00Z")], total_results: 1 },
        1,
        noop,
      ).items[0].createdAt,
    ).toBe("2024-10-15T09:00:00Z");
  });

  it("no reviews → empty items, total 0", () => {
    expect(
      parseReviews({ results: [], total_results: 0 }, 1, noop),
    ).toMatchObject({ items: [], total: 0 });
  });
});

describe("toAvatar (6b): TMDB path, external /https URL, or none", () => {
  it('"/https://secure.gravatar.com/…" → external URL without the leading slash', () => {
    expect(toAvatar("/https://secure.gravatar.com/avatar/abc.jpg")).toEqual({
      kind: "external",
      url: "https://secure.gravatar.com/avatar/abc.jpg",
    });
  });

  it("a plain TMDB path → TmdbImage URL", () => {
    expect(toAvatar("/mwR7rFHoDcobAx1i61I3skzMW3U.jpg")).toEqual({
      kind: "tmdb",
      url: tmdbImageUrl("/mwR7rFHoDcobAx1i61I3skzMW3U.jpg"),
    });
  });

  it.each([null, "", "/http://insecure.example/a.jpg"])(
    "%j → null (initials)",
    (path) => {
      expect(toAvatar(path)).toBeNull();
    },
  );
});

describe("reviews sub-block (DESIGN §4): degrade to empty, never silently", () => {
  it("absent reviews block → empty and logs tmdb_subblock_dropped (reason absent)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const body: Record<string, unknown> = detailBody();
    delete body.reviews;
    expect(parseMovieBody(body, ctx).reviews.items).toEqual([]);
    const logs = warn.mock.calls.map(([line]) => JSON.parse(line));
    expect(logs).toContainEqual(
      expect.objectContaining({
        event: "tmdb_subblock_dropped",
        block: "reviews",
        reason: "absent",
      }),
    );
  });

  it("a null reviews block is invalid, not silently empty", () => {
    const onInvalid = vi.fn();
    expect(parseReviews(null, 1, onInvalid).items).toEqual([]);
    expect(onInvalid).toHaveBeenCalledOnce();
  });

  it("an invalid reviews envelope → empty, logged", () => {
    const onInvalid = vi.fn();
    expect(parseReviews({ results: "nope" }, 1, onInvalid).items).toEqual([]);
    expect(onInvalid).toHaveBeenCalledOnce();
  });
});
