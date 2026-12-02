import { describe, expect, it } from "vitest";
import { video } from "@/test/fixtures";
import { pickTrailer } from "./trailer";

// Keys are chosen so that the expected winner does NOT sort first
// alphabetically: otherwise the key tie-break (rule 5) would pick the same
// video and the test wouldn't isolate the rule it names.

const RELEASE = "2020-06-01";
const key = (
  videos: Parameters<typeof pickTrailer>[0],
  release: string | null = RELEASE,
) => pickTrailer(videos, release)?.youtubeKey ?? null;

describe("pickTrailer (DESIGN §3, D8)", () => {
  it("official beats type: an official Teaser beats an unofficial Trailer", () => {
    const videos = [
      video({
        key: "athirdparty",
        type: "Trailer",
        official: false,
        name: "Fan trailer",
      }),
      video({
        key: "zofficialts",
        type: "Teaser",
        official: true,
        name: "Official Teaser",
      }),
    ];
    expect(pickTrailer(videos, RELEASE)).toEqual({
      youtubeKey: "zofficialts",
      name: "Official Teaser",
      type: "Teaser",
    });
  });

  it("among official videos, Trailer beats Teaser", () => {
    const videos = [
      video({
        key: "ateaser0001",
        type: "Teaser",
        published_at: "2020-05-30T00:00:00Z",
      }),
      video({
        key: "ztrailer001",
        type: "Trailer",
        published_at: "2020-01-01T00:00:00Z",
      }),
    ];
    expect(key(videos)).toBe("ztrailer001");
  });

  it("before release, the one closest to release wins", () => {
    const videos = [
      video({ key: "aearly00001", published_at: "2020-01-01T00:00:00Z" }),
      video({ key: "zclosest001", published_at: "2020-05-20T00:00:00Z" }),
    ];
    expect(key(videos)).toBe("zclosest001");
  });

  it("pre-release videos come before post-release ones", () => {
    const videos = [
      video({ key: "aafter00001", published_at: "2020-06-02T00:00:00Z" }),
      video({ key: "zbefore0001", published_at: "2019-01-01T00:00:00Z" }),
    ];
    expect(key(videos)).toBe("zbefore0001");
  });

  it("after release, the oldest wins", () => {
    const videos = [
      video({ key: "aafter2021x", published_at: "2021-01-01T00:00:00Z" }),
      video({ key: "zafter2020x", published_at: "2020-07-01T00:00:00Z" }),
    ];
    expect(key(videos)).toBe("zafter2020x");
  });

  it("releaseDate null: every video counts as before release, the newest wins", () => {
    const videos = [
      video({ key: "aolder00001", published_at: "2018-01-01T00:00:00Z" }),
      video({ key: "znewest0001", published_at: "2024-01-01T00:00:00Z" }),
    ];
    expect(key(videos, null)).toBe("znewest0001");
  });

  it("release compared at day granularity: a same-day trailer counts as after (accepted)", () => {
    const videos = [
      video({ key: "asameday001", published_at: "2020-06-01T15:00:00Z" }),
      video({ key: "zdaybefore1", published_at: "2020-05-31T15:00:00Z" }),
    ];
    expect(key(videos)).toBe("zdaybefore1");
  });

  it("an invalid published_at goes last", () => {
    const videos = [
      video({ key: "abaddate001", published_at: "not-a-date" }),
      video({ key: "zgooddate01", published_at: "2021-01-01T00:00:00Z" }),
    ];
    expect(key(videos)).toBe("zgooddate01");
  });

  it("ties break by key, alphabetically (deterministic)", () => {
    const videos = [
      video({ key: "bbbbbbbbbbb" }),
      video({ key: "aaaaaaaaaaa" }),
    ];
    expect(key(videos)).toBe("aaaaaaaaaaa");
  });

  it("no candidates → null: non-YouTube, non-Trailer/Teaser and unsafe keys are filtered out", () => {
    const videos = [
      video({ site: "Vimeo" }),
      video({ type: "Featurette" }),
      video({ key: "" }),
      video({ key: 'x"><script>' }),
    ];
    expect(pickTrailer(videos, RELEASE)).toBeNull();
    expect(pickTrailer([], RELEASE)).toBeNull();
  });
});
