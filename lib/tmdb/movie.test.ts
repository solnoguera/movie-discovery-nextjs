import { describe, expect, it, vi } from "vitest";
import { ctx, detailBody } from "@/test/fixtures";
import { parseMovieBody } from "./movie";

describe("parseMovieBody (DESIGN §3–§4): only id/title are required", () => {
  it("parses a full detail", () => {
    const movie = parseMovieBody(detailBody(), ctx);
    expect(movie).toMatchObject({
      id: 550,
      title: "Fight Club",
      originalTitle: null,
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
        profileUrl: "https://image.tmdb.org/t/p/original/en.jpg",
      },
    ]);
  });

  it.each([
    ["id", { id: undefined }],
    ["title", { title: "" }],
  ])("missing %s → throws unexpected_shape", (_, overrides) => {
    expect(() => parseMovieBody(detailBody(overrides), ctx)).toThrow(
      expect.objectContaining({ reason: "unexpected_shape" }),
    );
  });

  it("a broken sub-block becomes empty and logs tmdb_subblock_dropped (D6)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const movie = parseMovieBody(
      detailBody({ videos: "nope", credits: { cast: 1 } }),
      ctx,
    );
    expect(movie.trailer).toBeNull();
    expect(movie.cast).toEqual([]);
    expect(movie.directors).toEqual([]);
    const blocks = warn.mock.calls.map(([line]) => JSON.parse(line).block);
    expect(blocks).toEqual(expect.arrayContaining(["videos", "credits"]));
  });

  it("items present but all invalid still log (no contract change hidden as empty)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const movie = parseMovieBody(
      detailBody({ credits: { cast: [{ id: "x" }], crew: [] } }),
      ctx,
    );
    expect(movie.cast).toEqual([]);
    expect(JSON.parse(warn.mock.calls[0][0])).toMatchObject({
      event: "tmdb_subblock_dropped",
      block: "cast",
    });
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

  it("TMDB traps: runtime 0 → null, no votes → rating null, original title only when it differs", () => {
    const movie = parseMovieBody(
      detailBody({
        runtime: 0,
        vote_count: 0,
        original_title: "El club de la pelea",
        original_language: "es",
      }),
      ctx,
    );
    expect(movie.runtimeMinutes).toBeNull();
    expect(movie.rating).toBeNull();
    expect(movie.originalTitle).toBe("El club de la pelea");
    expect(movie.originalLanguage).toBe("es");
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
