// TMDB image URLs and the width → pre-sized rendition mapping used by the
// TmdbImage loader (DESIGN.md §6). Shared by server mappers and the client
// component, so it must stay free of `server-only` and secrets.

const IMAGE_BASE = "https://image.tmdb.org/t/p";
const ORIGINAL_SEGMENT = "/original/";

export type ImageKind = "poster" | "backdrop" | "profile" | "logo";

// Widths TMDB serves pre-sized for each image kind.
const SIZES: Record<ImageKind, readonly number[]> = {
  poster: [92, 154, 185, 342, 500, 780],
  backdrop: [300, 780, 1280],
  profile: [45, 185],
  // Provider logos render at 48px: always w92 (~2x).
  logo: [92],
};

// Backdrops never fall back to `original`: it's often 3840px and several MB,
// and the hero backdrop is the LCP image. w1280 is sharp enough full-bleed
// under a gradient. Posters and profiles keep `original` as the last resort.
const ALLOW_ORIGINAL: Record<ImageKind, boolean> = {
  poster: true,
  backdrop: false,
  profile: true,
  logo: false,
};

// Accept a rendition up to 10% narrower than requested: next/image snaps to
// its own widths (48, 96, …), so a 40px avatar asks for 48 and would skip
// w45 (5 KB) for w185 (56 KB). 10% is visually indistinguishable.
const TOLERANCE = 0.9;

/** Domain URL for a TMDB path: the original rendition, or null. */
export function tmdbImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${IMAGE_BASE}/original${path.startsWith("/") ? path : `/${path}`}`;
}

/** Smallest TMDB rendition at least 90% of `width`. Above the largest: `original`,
 *  or the largest rendition for kinds that don't allow it. */
export function tmdbSizedUrl(
  src: string,
  kind: ImageKind,
  width: number,
): string {
  if (!src.startsWith(IMAGE_BASE) || !src.includes(ORIGINAL_SEGMENT))
    return src;
  const sizes = SIZES[kind];
  const size =
    sizes.find((w) => w >= width * TOLERANCE) ??
    (ALLOW_ORIGINAL[kind] ? null : sizes.at(-1));
  return size ? src.replace(ORIGINAL_SEGMENT, `/w${size}/`) : src;
}
