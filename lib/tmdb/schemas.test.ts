import { describe, expect, it } from "vitest";
import { MovieIdSchema } from "./schemas";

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
