// pickTrailer (DESIGN.md §3). Pure module: no `server-only`, no env (D8).
import type { RawVideo } from "./schemas";
import type { Trailer, TrailerType } from "./types";

const TYPE_RANK: Record<TrailerType, number> = { Trailer: 0, Teaser: 1 };

// YouTube ids are URL-safe base64. Anything else never reaches an embed URL.
const YOUTUBE_KEY = /^[A-Za-z0-9_-]+$/;

const BEFORE = 0; // published on/before release (or release unknown)
const AFTER = 1;
const INVALID_DATE = 2;

type Candidate = {
  video: RawVideo;
  type: TrailerType;
  publishedMs: number | null;
};

function isTrailerType(type: string): type is TrailerType {
  return Object.hasOwn(TYPE_RANK, type);
}

function parseMs(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * 1. YouTube, non-empty key, Trailer/Teaser only; none → null.
 * 2. Official first. 3. Trailer before Teaser.
 * 4. Published on/before release first (closest to release wins), then after
 *    release (oldest wins). Unknown release: all count as before, newest wins.
 *    Invalid published_at goes last. Release compared at day granularity
 *    (midnight UTC); a same-day trailer can count as "after" (accepted).
 * 5. Tie-break: key, alphabetical (deterministic).
 */
export function pickTrailer(
  videos: readonly RawVideo[],
  releaseDate: string | null,
): Trailer | null {
  const releaseMs = parseMs(releaseDate ? `${releaseDate}T00:00:00Z` : null);

  const candidates: Candidate[] = [];
  for (const video of videos) {
    if (
      video.site !== "YouTube" ||
      !YOUTUBE_KEY.test(video.key) ||
      !isTrailerType(video.type)
    )
      continue;
    candidates.push({
      video,
      type: video.type,
      publishedMs: parseMs(video.published_at),
    });
  }
  if (candidates.length === 0) return null;

  const bucket = (c: Candidate) =>
    c.publishedMs === null
      ? INVALID_DATE
      : releaseMs === null || c.publishedMs <= releaseMs
        ? BEFORE
        : AFTER;

  candidates.sort((a, b) => {
    if (a.video.official !== b.video.official) return a.video.official ? -1 : 1;
    if (TYPE_RANK[a.type] !== TYPE_RANK[b.type])
      return TYPE_RANK[a.type] - TYPE_RANK[b.type];
    const ba = bucket(a);
    const bb = bucket(b);
    if (ba !== bb) return ba - bb;
    // Same bucket, so both dates are valid here unless the bucket is INVALID_DATE.
    const pa = a.publishedMs ?? 0;
    const pb = b.publishedMs ?? 0;
    if (ba === BEFORE && pa !== pb) return pb - pa; // closest to release = newest before it
    if (ba === AFTER && pa !== pb) return pa - pb; // oldest after release
    return a.video.key < b.video.key ? -1 : a.video.key > b.video.key ? 1 : 0;
  });

  const { video, type } = candidates[0];
  return { youtubeKey: video.key, name: video.name, type };
}
