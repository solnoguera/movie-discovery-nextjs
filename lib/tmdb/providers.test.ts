import { describe, expect, it, vi } from "vitest";
import { tmdbImageUrl } from "./images";
import { parseUsProviders, PROVIDER_GROUPS } from "./providers";

const p = (provider_name: string, display_priority: number) => ({
  provider_name,
  display_priority,
  logo_path: `/${provider_name.toLowerCase().replace(/\s/g, "")}.png`,
  provider_id: display_priority,
});
const noop = () => {};
const us = (groups: Record<string, unknown>) => ({ results: { US: groups } });

describe("parseUsProviders (DESIGN §5, D14): US only, five groups", () => {
  it("all groups → Stream (flatrate), Free, Free with ads, Rent, Buy, trimmed to name/logo/priority", () => {
    const block = us({
      link: "https://www.themoviedb.org/movie/550-fight-club/watch?locale=US",
      flatrate: [p("Netflix", 1)],
      free: [p("Kanopy", 4)],
      ads: [p("Pluto TV", 5)],
      rent: [p("Apple TV", 2)],
      buy: [p("Amazon Video", 3)],
    });
    expect(parseUsProviders(block, noop)).toEqual({
      link: "https://www.themoviedb.org/movie/550-fight-club/watch?locale=US",
      stream: [
        {
          name: "Netflix",
          logoUrl: tmdbImageUrl("/netflix.png"),
          displayPriority: 1,
        },
      ],
      free: [
        {
          name: "Kanopy",
          logoUrl: tmdbImageUrl("/kanopy.png"),
          displayPriority: 4,
        },
      ],
      ads: [
        {
          name: "Pluto TV",
          logoUrl: tmdbImageUrl("/plutotv.png"),
          displayPriority: 5,
        },
      ],
      rent: [
        {
          name: "Apple TV",
          logoUrl: tmdbImageUrl("/appletv.png"),
          displayPriority: 2,
        },
      ],
      buy: [
        {
          name: "Amazon Video",
          logoUrl: tmdbImageUrl("/amazonvideo.png"),
          displayPriority: 3,
        },
      ],
    });
  });

  it("group order: options with no extra payment first", () => {
    expect(PROVIDER_GROUPS.map((g) => g.label)).toEqual([
      "Stream",
      "Free",
      "Free with ads",
      "Rent",
      "Buy",
    ]);
  });

  it("a movie only on ads → shows Free with ads, not the empty message", () => {
    const providers = parseUsProviders(us({ ads: [p("Pluto TV", 78)] }), noop);
    expect(providers).not.toBeNull();
    expect(providers?.ads.map((x) => x.name)).toEqual(["Pluto TV"]);
  });

  it("each group is ordered by display_priority (not TMDB's array order)", () => {
    const providers = parseUsProviders(
      us({ rent: [p("Late", 40), p("First", 2), p("Middle", 13)] }),
      noop,
    );
    expect(providers?.rent.map((x) => x.name)).toEqual([
      "First",
      "Middle",
      "Late",
    ]);
  });

  it("a missing or invalid display_priority sorts last", () => {
    const providers = parseUsProviders(
      us({ buy: [{ provider_name: "NoPriority" }, p("Ranked", 50)] }),
      noop,
    );
    expect(providers?.buy.map((x) => x.name)).toEqual(["Ranked", "NoPriority"]);
  });

  it("duplicates within a group are deduped, keeping the highest-priority copy", () => {
    const providers = parseUsProviders(
      us({ buy: [p("Amazon Video", 30), p("Amazon Video", 3)] }),
      noop,
    );
    expect(providers?.buy).toEqual([
      {
        name: "Amazon Video",
        logoUrl: tmdbImageUrl("/amazonvideo.png"),
        displayPriority: 3,
      },
    ]);
  });

  it("only results.US is read: other regions are dropped", () => {
    const providers = parseUsProviders(
      {
        results: {
          US: { buy: [p("Amazon Video", 1)] },
          AR: { flatrate: [p("Netflix", 1)] },
        },
      },
      noop,
    );
    expect(providers?.buy).toHaveLength(1);
    expect(JSON.stringify(providers)).not.toContain("Netflix");
  });

  it.each([
    ["block absent", undefined],
    ["no US entry", { results: { AR: { flatrate: [p("Netflix", 1)] } } }],
    ["US with only a link", us({ link: "https://x.test" })],
    [
      "all five groups empty",
      us({ flatrate: [], free: [], ads: [], rent: [], buy: [] }),
    ],
  ])('%s → null ("Not available to stream in the US.")', (_, block) => {
    expect(parseUsProviders(block, noop)).toBeNull();
  });

  it("a non-https link is dropped (never rendered as an href)", () => {
    expect(
      parseUsProviders(
        us({ link: "javascript:alert(1)", buy: [p("Amazon Video", 1)] }),
        noop,
      )?.link,
    ).toBeNull();
  });
});

describe("parseUsProviders (DESIGN §4): a contract change is logged, never a silent 'not available'", () => {
  it.each([
    ["invalid envelope", { results: "nope" }],
    ["US is not an object", { results: { US: null } }],
    ["a group is not an array", us({ flatrate: { name: "Netflix" } })],
    ["items present but none valid", us({ flatrate: [{ name: "Netflix" }] })],
  ])("%s → onInvalid", (_, block) => {
    const onInvalid = vi.fn();
    parseUsProviders(block, onInvalid);
    expect(onInvalid).toHaveBeenCalled();
  });

  it("one invalid item is dropped, the others kept, nothing logged", () => {
    const onInvalid = vi.fn();
    const providers = parseUsProviders(
      us({ buy: [{ provider_name: "" }, p("Amazon Video", 1)] }),
      onInvalid,
    );
    expect(providers?.buy.map((x) => x.name)).toEqual(["Amazon Video"]);
    expect(onInvalid).not.toHaveBeenCalled();
  });
});
