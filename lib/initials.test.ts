import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials (D13: cast placeholder) — regression table", () => {
  it.each([
    ["Edward Norton", "EN"],
    ["Zendaya", "Z"],
    ["Robert Downey Jr.", "RD"],
    ["Sammy Davis Jr", "SD"],
    ['"Weird Al" Yankovic', "WY"],
    ["(Uncredited)", "U"],
    ["Mad Ali R.", "MR"],
    ["Émile Hirsch", "ÉH"],
    ["渡辺 謙", "渡謙"],
    ["   ", "?"],
  ])("%j → %s", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
