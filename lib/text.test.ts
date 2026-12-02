import { describe, expect, it } from "vitest";
import { formatDate, stripMarkdown, truncateAtWord } from "./text";

describe("stripMarkdown (6b: reviews as plain text, no markdown library)", () => {
  it.each([
    ["**bold** and __bold__", "bold and bold"],
    ["*em* and _em_", "em and em"],
    ["see [the trailer](https://example.com) now", "see the trailer now"],
    ["one\n\n\n\ntwo\nthree", "one two three"],
    ["snake_case_name and 2*3*4 stay", "snake_case_name and 2*3*4 stay"],
    ["<script>alert(1)</script>", "<script>alert(1)</script>"], // left as text; React escapes it
    [
      "[film](https://en.wikipedia.org/wiki/Fight_Club_(film)) rocks",
      "film rocks",
    ],
    ["![poster](https://x.test/p.jpg) here", "poster here"],
    // Pinned behavior of the "basic syntax" scope (D15):
    ["__init__ and 2**3**4", "init and 234"],
    ["- bullet\n# heading\n> quote", "- bullet # heading > quote"],
    ["**unclosed bold", "**unclosed bold"],
  ])("%j → %j", (input, expected) => {
    expect(stripMarkdown(input)).toBe(expected);
  });
});

describe("truncateAtWord (6b: ~300 chars, cut on a word boundary, with …)", () => {
  it("cuts at the last space within the limit and appends …", () => {
    expect(truncateAtWord("The quick brown fox jumps", 12)).toEqual({
      text: "The quick…",
      truncated: true,
    });
  });

  it("never cuts inside a word", () => {
    const { text } = truncateAtWord("alpha beta gamma delta", 13);
    expect(text).toBe("alpha beta…");
  });

  it("drops trailing punctuation before the …", () => {
    expect(truncateAtWord("Great movie, really great.", 13).text).toBe(
      "Great movie…",
    );
  });

  it("a boundary too early to keep most text → hard cut instead", () => {
    const text = `Wow ${"x".repeat(400)}`;
    const { text: out } = truncateAtWord(text, 300);
    expect(Array.from(out)).toHaveLength(301);
    expect(out.startsWith("Wow x")).toBe(true);
  });

  it("a space exactly at the limit → 300 chars + …", () => {
    const text = `${"a".repeat(300)} tail`;
    expect(truncateAtWord(text, 300).text).toBe(`${"a".repeat(300)}…`);
  });

  it("text that fits is unchanged", () => {
    expect(truncateAtWord("short", 300)).toEqual({
      text: "short",
      truncated: false,
    });
  });
});

describe("formatDate (6b: en-US dates)", () => {
  it('"2024-10-15T…Z" → "Oct 15, 2024"', () => {
    expect(formatDate("2024-10-15T12:00:00.000Z")).toBe("Oct 15, 2024");
  });

  it("invalid → null", () => {
    expect(formatDate("nope")).toBeNull();
  });
});
