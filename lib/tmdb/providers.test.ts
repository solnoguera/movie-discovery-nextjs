import { describe, expect, it, vi } from "vitest";
import { tmdbImageUrl } from "./images";
import { parseUsProviders } from "./providers";

const p = (provider_name: string, display_priority: number) => ({
  provider_name,
  display_priority,
  logo_path: `/${provider_name.toLowerCase().replace(/\s/g, "")}.png`,
  provider_id: display_priority,
});
const noop = () => {};

describe("parseUsProviders (DESIGN §5: US only, Stream/Rent/Buy)", () => {
  it("US with the three groups → Stream (flatrate), Rent and Buy, trimmed to name/logo/priority", () => {
    const block = {
      results: {
        US: {
          link: "https://www.themoviedb.org/movie/550-fight-club/watch?locale=US",
          flatrate: [p("Netflix", 1)],
          rent: [p("Apple TV", 2)],
          buy: [p("Amazon Video", 3)],
        },
      },
    };
    expect(parseUsProviders(block, noop)).toEqual({
      link: "https://www.themoviedb.org/movie/550-fight-club/watch?locale=US",
      stream: [
        {
          name: "Netflix",
          logoUrl: tmdbImageUrl("/netflix.png"),
          displayPriority: 1,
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

  it("each group is ordered by display_priority (not by TMDB's array order)", () => {
    const block = {
      results: {
        US: { rent: [p("Late", 40), p("First", 2), p("Middle", 13)] },
      },
    };
    expect(parseUsProviders(block, noop)?.rent.map((x) => x.name)).toEqual([
      "First",
      "Middle",
      "Late",
    ]);
  });

  it("only results.US is read: other regions are dropped", () => {
    const block = {
      results: {
        US: { buy: [p("Amazon Video", 1)] },
        AR: { flatrate: [p("Netflix", 1)] },
      },
    };
    const providers = parseUsProviders(block, noop);
    expect(JSON.stringify(providers)).not.toContain("Netflix");
  });

  it.each([
    ["block absent", undefined],
    ["no US entry", { results: { AR: { flatrate: [p("Netflix", 1)] } } }],
    [
      "US without Stream/Rent/Buy",
      { results: { US: { link: "https://x.test", ads: [p("Pluto TV", 1)] } } },
    ],
    [
      "US with empty groups",
      { results: { US: { flatrate: [], rent: [], buy: [] } } },
    ],
  ])('%s → null ("Not available to stream in the US.")', (_, block) => {
    expect(parseUsProviders(block, noop)).toBeNull();
  });

  it("an invalid envelope → null, logged like other sub-blocks (§4)", () => {
    const onInvalid = vi.fn();
    expect(parseUsProviders({ results: "nope" }, onInvalid)).toBeNull();
    expect(onInvalid).toHaveBeenCalledOnce();
  });

  it("a non-https link is dropped (never rendered as an href)", () => {
    const block = {
      results: {
        US: { link: "javascript:alert(1)", buy: [p("Amazon Video", 1)] },
      },
    };
    expect(parseUsProviders(block, noop)?.link).toBeNull();
  });
});
