import { describe, expect, it } from "vitest";
import { activeTrendingPath } from "./navigation";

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
