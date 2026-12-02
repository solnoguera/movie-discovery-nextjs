import { describe, expect, it } from "vitest";
import { activeTrendingPath, backLabel, searchListPath } from "./navigation";

describe("activeTrendingPath (D12: tabs only on trending pages, aria-current on the exact match)", () => {
  it.each([
    ["/", "/"],
    ["/week", "/week"],
  ])("%s → %s", (pathname, expected) => {
    expect(activeTrendingPath(pathname)).toBe(expected);
  });

  it.each(["/movie/550", "/weekly", "/search", "/_not-found", ""])(
    "%j → null (tabs hidden)",
    (pathname) => {
      expect(activeTrendingPath(pathname)).toBeNull();
    },
  );
});

describe("Back link destination (D13): last list seen, trending or search", () => {
  it("search list paths keep what the user typed, URL-encoded", () => {
    expect(searchListPath("Fight Club")).toBe("/search?q=Fight%20Club");
    expect(searchListPath("")).toBe("/search");
  });

  it.each([
    ["/", "Back to trending"],
    ["/week", "Back to trending"],
    ["/search?q=fight", "Back to search results"],
    ["/search", "Back to search results"],
  ] as const)("%s → %s", (path, label) => {
    expect(backLabel(path)).toBe(label);
  });
});
