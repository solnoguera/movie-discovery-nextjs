// Plain-text helpers for user-written content (reviews). Pure. No markdown
// library: React escapes whatever is left, so rendering as text is safe.

/** Strips basic markdown so it reads as plain text: links [x](url) and images
 *  ![alt](url) → x/alt (one level of parentheses allowed in the URL),
 *  **x** / __x__ / *x* / _x_ → x, and collapses all whitespace (multiple
 *  line breaks included) into single spaces. */
export function stripMarkdown(input: string): string {
  return input
    .replace(/!?\[([^\]]*)\]\((?:[^()\s]|\([^()\s]*\))*\)/g, "$1") // [text](url), ![alt](url)
    .replace(/(\*\*|__)(.+?)\1/g, "$2") // **bold** / __bold__
    .replace(/(^|[^\w*])\*(?!\s)([^*]+?)\*(?=[^\w*]|$)/g, "$1$2") // *em*, not 2*3*4
    .replace(/(^|[^\w])_(?!\s)([^_]+?)_(?=[^\w]|$)/g, "$1$2") // _em_, not snake_case
    .replace(/\s+/g, " ")
    .trim();
}

/** Excerpt input bound: only ~300 chars are shown, so stripping a whole review
 *  (up to ~10 KB) is wasted work, and it keeps the regexes' worst case
 *  (quadratic on hostile input, never exponential) small. */
export const EXCERPT_SOURCE_LIMIT = 2000;

/** Cuts at the last word boundary within `max` characters (code points) and
 *  appends "…". Text that already fits is returned unchanged. A boundary so
 *  early that most text would be lost ("Wow " + a 400-char URL) is ignored in
 *  favor of a hard cut; hard cuts are by code point, so a ZWJ emoji or flag
 *  can be split (accepted). */
export function truncateAtWord(
  text: string,
  max: number,
): { text: string; truncated: boolean } {
  const chars = Array.from(text);
  if (chars.length <= max) return { text, truncated: false };
  const slice = chars.slice(0, max + 1).join("");
  const lastSpace = slice.lastIndexOf(" ");
  const cut =
    lastSpace >= max * 0.6
      ? slice.slice(0, lastSpace)
      : chars.slice(0, max).join("");
  return { text: `${cut.replace(/[\s.,;:!?…-]+$/, "")}…`, truncated: true };
}

/** "Oct 15, 2024". UTC so server rendering is deterministic. */
export function formatDate(iso: string): string | null {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(ms);
}

/** Only https URLs become hrefs (no javascript: URLs from third-party data). */
export function safeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
