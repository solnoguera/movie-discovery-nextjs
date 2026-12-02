import { describe, expect, it } from "vitest";
import { MovieIdSchema, SearchQuerySchema } from "./schemas";

describe("MovieIdSchema (D7): canonical ids only, checked on the raw param", () => {
  it.each([
    ["550", 550],
    ["1", 1],
    ["99999999", 99999999],
  ])("accepts %s", (raw, id) => {
    expect(MovieIdSchema.parse(raw)).toBe(id);
  });

  it.each([
    "0550",
    "550.0",
    "abc",
    "123456789",
    "",
    "-1",
    " 550",
    "550 ",
    "5e2",
  ])("rejects %j", (raw) => {
    expect(MovieIdSchema.safeParse(raw).success).toBe(false);
  });
});

describe("SearchQuerySchema (DESIGN §3, D16): normalized only for TMDB", () => {
  it.each([
    ["  Fight Club ", "fight club"],
    ["ab", "ab"],
    ["Amélie", "amélie"],
  ])("%j → %j", (raw, normalized) => {
    expect(SearchQuerySchema.parse(raw)).toBe(normalized);
  });

  it.each(["", " ", "a", " a ", "x".repeat(101)])(
    "%j → not searchable (no request)",
    (raw) => {
      expect(SearchQuerySchema.safeParse(raw).success).toBe(false);
    },
  );
});
