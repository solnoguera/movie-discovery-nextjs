// Small builders for raw TMDB shapes used across tests.
import type { RawVideo } from "@/lib/tmdb/schemas";

export const ctx = { path: "/test", route: "test" };

export function video(overrides: Partial<RawVideo> = {}): RawVideo {
  return {
    key: "aaaaaaaaaaa",
    site: "YouTube",
    type: "Trailer",
    name: "Trailer",
    official: true,
    published_at: "2020-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export function listItem(id: number, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Movie ${id}`,
    overview: "An overview.",
    poster_path: `/p${id}.jpg`,
    backdrop_path: `/b${id}.jpg`,
    release_date: "2020-05-01",
    vote_average: 7.5,
    vote_count: 100,
    ...overrides,
  };
}

export function detailBody(overrides: Record<string, unknown> = {}) {
  return {
    id: 550,
    title: "Fight Club",
    original_title: "Fight Club",
    original_language: "en",
    overview: "An insomniac office worker...",
    tagline: "Mischief. Mayhem. Soap.",
    poster_path: "/poster.jpg",
    backdrop_path: "/backdrop.jpg",
    release_date: "1999-10-15",
    runtime: 139,
    vote_average: 8.4,
    vote_count: 30000,
    genres: [
      { id: 18, name: "Drama" },
      { id: 53, name: "Thriller" },
    ],
    videos: { results: [video({ key: "trailer1234" })] },
    credits: {
      cast: [
        {
          id: 819,
          name: "Edward Norton",
          character: "Narrator",
          profile_path: "/en.jpg",
          order: 0,
        },
      ],
      crew: [{ id: 7467, name: "David Fincher", job: "Director" }],
    },
    "watch/providers": { results: {} },
    reviews: { results: [], total_results: 0 },
    recommendations: { results: [] },
    ...overrides,
  };
}
