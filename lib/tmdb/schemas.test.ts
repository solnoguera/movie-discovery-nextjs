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

describe("SearchQuerySchema (DESIGN §3, D16): 1–100 code points, normalized only for TMDB", () => {
  it.each([
    ["  Fight Club ", "fight club"],
    ["a", "a"],
    ["乱", "乱"], // Kurosawa's Ran: one character, searchable
    ["Amélie", "amélie"],
    ["😀".repeat(100), "😀".repeat(100)], // 100 code points (200 UTF-16 units)
    ["İ".repeat(100), "i̇".repeat(100)], // length checked before lowercasing
  ])("%j → %j", (raw, normalized) => {
    expect(SearchQuerySchema.parse(raw)).toBe(normalized);
  });

  it.each(["", " ", "x".repeat(101), "😀".repeat(101)])(
    "%j → not searchable (no request)",
    (raw) => {
      expect(SearchQuerySchema.safeParse(raw).success).toBe(false);
    },
  );
});
