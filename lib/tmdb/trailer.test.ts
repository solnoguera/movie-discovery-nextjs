import { describe, expect, it } from "vitest";
import { video } from "@/test/fixtures";
import { pickTrailer } from "./trailer";

const RELEASE = "2020-06-01";
const key = (
  videos: Parameters<typeof pickTrailer>[0],
  release: string | null = RELEASE,
) => pickTrailer(videos, release)?.youtubeKey ?? null;

describe("pickTrailer (DESIGN §3, D8)", () => {
  it("official beats type: an official Teaser beats an unofficial Trailer", () => {
    const videos = [
      video({ key: "thirdparty1", type: "Trailer", official: false }),
      video({ key: "officialtsr", type: "Teaser", official: true }),
    ];
    expect(pickTrailer(videos, RELEASE)).toEqual({
      youtubeKey: "officialtsr",
      name: "Trailer",
      type: "Teaser",
    });
  });

  it("among official videos, Trailer beats Teaser", () => {
    const videos = [
      video({
        key: "teaser00001",
        type: "Teaser",
        published_at: "2020-05-30T00:00:00Z",
      }),
      video({
        key: "trailer0001",
        type: "Trailer",
        published_at: "2020-01-01T00:00:00Z",
      }),
    ];
    expect(key(videos)).toBe("trailer0001");
  });

  it("before release, the one closest to release wins", () => {
    const videos = [
      video({ key: "early000001", published_at: "2020-01-01T00:00:00Z" }),
      video({ key: "closest0001", published_at: "2020-05-20T00:00:00Z" }),
    ];
    expect(key(videos)).toBe("closest0001");
  });

  it("pre-release videos come before post-release ones; after release the oldest wins", () => {
    expect(
      key([
        video({ key: "after000001", published_at: "2020-06-02T00:00:00Z" }),
        video({ key: "before00001", published_at: "2019-01-01T00:00:00Z" }),
      ]),
    ).toBe("before00001");
    expect(
      key([
        video({ key: "after2021xx", published_at: "2021-01-01T00:00:00Z" }),
        video({ key: "after2020xx", published_at: "2020-07-01T00:00:00Z" }),
      ]),
    ).toBe("after2020xx");
  });

  it("releaseDate null: every video counts as before release, the newest wins", () => {
    const videos = [
      video({ key: "older000001", published_at: "2018-01-01T00:00:00Z" }),
      video({ key: "newest00001", published_at: "2024-01-01T00:00:00Z" }),
    ];
    expect(key(videos, null)).toBe("newest00001");
  });

  it("release compared at day granularity: a same-day trailer counts as after (accepted)", () => {
    const videos = [
      video({ key: "sameday0001", published_at: "2020-06-01T15:00:00Z" }),
      video({ key: "daybefore01", published_at: "2020-05-31T15:00:00Z" }),
    ];
    expect(key(videos)).toBe("daybefore01");
  });

  it("an invalid published_at goes last", () => {
    const videos = [
      video({ key: "baddate0001", published_at: "not-a-date" }),
      video({ key: "gooddate001", published_at: "2021-01-01T00:00:00Z" }),
    ];
    expect(key(videos)).toBe("gooddate001");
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
