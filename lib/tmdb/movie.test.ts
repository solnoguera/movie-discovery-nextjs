import { describe, expect, it, vi } from "vitest";
import { ctx, detailBody } from "@/test/fixtures";
import { tmdbImageUrl } from "./images";
import { parseMovieBody } from "./movie";

const warnings = () => {
  const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
  return () => spy.mock.calls.map(([line]) => JSON.parse(line));
};

describe("parseMovieBody (DESIGN §3): only id/title are required", () => {
  it("parses a full detail into the domain shape", () => {
    const movie = parseMovieBody(detailBody(), ctx);
    expect(movie).toMatchObject({
      id: 550,
      title: "Fight Club",
      runtimeMinutes: 139,
      genres: ["Drama", "Thriller"],
      directors: ["David Fincher"],
      trailer: { youtubeKey: "trailer1234", type: "Trailer" },
    });
    expect(movie.cast).toEqual([
      {
        id: 819,
        name: "Edward Norton",
        character: "Narrator",
        profileUrl: tmdbImageUrl("/en.jpg"),
      },
    ]);
  });

  it.each([
    ["id absent", { id: undefined }],
    ["title absent", { title: undefined }],
    ["title empty", { title: "" }],
    ["title whitespace", { title: "   " }],
  ])("%s → throws unexpected_shape", (_, overrides) => {
    expect(() => parseMovieBody(detailBody(overrides), ctx)).toThrow(
      expect.objectContaining({ reason: "unexpected_shape" }),
    );
  });
});

describe("parseMovieBody (DESIGN §4): sub-blocks degrade to empty, never silently", () => {
  it("a broken videos block → no trailer, logged", () => {
    const logs = warnings();
    expect(
      parseMovieBody(detailBody({ videos: "nope" }), ctx).trailer,
    ).toBeNull();
    expect(logs()).toContainEqual(
      expect.objectContaining({
        event: "tmdb_subblock_dropped",
        block: "videos",
      }),
    );
  });

  it("a broken credits block → no cast or directors, logged", () => {
    const logs = warnings();
    const movie = parseMovieBody(detailBody({ credits: { cast: 1 } }), ctx);
    expect(movie.cast).toEqual([]);
    expect(movie.directors).toEqual([]);
    expect(logs()).toContainEqual(
      expect.objectContaining({ block: "credits" }),
    );
  });

  it("items present but all invalid → empty, still logged (no contract change hidden as empty)", () => {
    const logs = warnings();
    expect(
      parseMovieBody(
        detailBody({ credits: { cast: [{ id: "x" }], crew: [] } }),
        ctx,
      ).cast,
    ).toEqual([]);
    expect(logs()).toContainEqual(expect.objectContaining({ block: "cast" }));
  });

  it("absent appended blocks degrade to empty without failing the detail, and are logged", () => {
    const logs = warnings();
    const body: Record<string, unknown> = detailBody();
    for (const key of [
      "videos",
      "credits",
      "genres",
      "watch/providers",
      "reviews",
      "recommendations",
    ])
      delete body[key];
    const movie = parseMovieBody(body, ctx);
    expect(movie).toMatchObject({
      trailer: null,
      cast: [],
      directors: [],
      genres: [],
      watchProviders: null,
    });
    const absent = logs()
      .filter((l) => l.reason === "absent")
      .map((l) => l.block);
    expect(absent).toEqual([
      "videos",
      "credits",
      "watch/providers",
      "reviews",
      "recommendations",
    ]);
  });

  it("one invalid genre doesn't wipe the others", () => {
    const movie = parseMovieBody(
      detailBody({
        genres: [
          { id: 1, name: "" },
          { id: 18, name: "Drama" },
        ],
      }),
      ctx,
    );
    expect(movie.genres).toEqual(["Drama"]);
  });

  it("a non-array genres block → no genres, logged", () => {
    const logs = warnings();
    expect(parseMovieBody(detailBody({ genres: "Drama" }), ctx).genres).toEqual(
      [],
    );
    expect(logs()).toContainEqual(expect.objectContaining({ block: "genres" }));
  });
});

describe("parseMovieBody (DESIGN §3 data contract): TMDB traps", () => {
  it("runtime 0 → null (hidden)", () => {
    expect(
      parseMovieBody(detailBody({ runtime: 0 }), ctx).runtimeMinutes,
    ).toBeNull();
  });

  it("no votes → rating null (never shown as 0.0)", () => {
    expect(
      parseMovieBody(detailBody({ vote_count: 0 }), ctx).rating,
    ).toBeNull();
  });

  it("original title only when it differs, with its language", () => {
    expect(parseMovieBody(detailBody(), ctx).originalTitle).toBeNull();
    const movie = parseMovieBody(
      detailBody({
        original_title: "El club de la pelea",
        original_language: "es",
      }),
      ctx,
    );
    expect(movie).toMatchObject({
      originalTitle: "El club de la pelea",
      originalLanguage: "es",
    });
  });

  it("the same actor in several roles is merged (unique ids for React keys)", () => {
    const cast = [
      { id: 1, name: "Peter Sellers", character: "Mandrake", order: 0 },
      { id: 1, name: "Peter Sellers", character: "Muffley", order: 1 },
    ];
    const movie = parseMovieBody(
      detailBody({ credits: { cast, crew: [] } }),
      ctx,
    );
    expect(movie.cast).toHaveLength(1);
    expect(movie.cast[0].character).toBe("Mandrake / Muffley");
  });
});

describe('parseMovieBody: recommendations ("More like this")', () => {
  const item = (id: number) => ({
    id,
    title: `Rec ${id}`,
    poster_path: `/r${id}.jpg`,
    release_date: "2001-01-01",
    vote_average: 7,
    vote_count: 10,
  });

  it("maps valid items, drops the movie itself and duplicates, caps at 12", () => {
    const results = [
      item(550),
      item(1),
      item(1),
      ...Array.from({ length: 20 }, (_, i) => item(i + 2)),
    ];
    const recs = parseMovieBody(
      detailBody({ recommendations: { results } }),
      ctx,
    ).recommendations;
    expect(recs).toHaveLength(12);
    expect(recs[0]).toMatchObject({ id: 1, title: "Rec 1", year: 2001 });
    expect(recs.some((r) => r.id === 550)).toBe(false);
  });

  it("empty → [] (section hidden), no log", () => {
    const logs = warnings();
    expect(
      parseMovieBody(detailBody({ recommendations: { results: [] } }), ctx)
        .recommendations,
    ).toEqual([]);
    expect(logs()).toEqual([]);
  });

  it("broken or all-invalid block → [] and logged (degrades like any sub-block)", () => {
    const logs = warnings();
    parseMovieBody(detailBody({ recommendations: "nope" }), ctx);
    parseMovieBody(
      detailBody({ recommendations: { results: [{ id: "x" }] } }),
      ctx,
    );
    expect(logs().filter((l) => l.block === "recommendations")).toHaveLength(2);
  });
});
