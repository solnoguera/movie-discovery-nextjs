import { describe, expect, it } from "vitest";
import { tmdbImageUrl, tmdbSizedUrl } from "./images";

const src = tmdbImageUrl("/x.jpg")!;
const size = (kind: Parameters<typeof tmdbSizedUrl>[1], width: number) =>
  tmdbSizedUrl(src, kind, width).match(/\/t\/p\/([^/]+)\//)?.[1];

describe("tmdbSizedUrl (DESIGN §6: width → TMDB pre-sized rendition)", () => {
  it.each([
    ["poster", 160, "w154"], // within 10%
    ["poster", 220, "w342"], // 198 > 185 → next rendition up
    ["poster", 342, "w342"],
    ["poster", 380, "w342"], // within 10%
    ["poster", 640, "w780"],
    ["poster", 3840, "original"],
    ["backdrop", 3840, "w1280"], // backdrops never go to original (LCP)
    ["profile", 48, "w45"], // 40px avatar snapped to 48 by next/image
    ["profile", 96, "w185"],
    ["logo", 96, "w92"],
  ] as const)("%s at %ipx → %s", (kind, width, expected) => {
    expect(size(kind, width)).toBe(expected);
  });

  it("non-TMDB URLs pass through unchanged", () => {
    expect(
      tmdbSizedUrl("https://img.youtube.com/vi/x/hqdefault.jpg", "poster", 300),
    ).toBe("https://img.youtube.com/vi/x/hqdefault.jpg");
  });
});
