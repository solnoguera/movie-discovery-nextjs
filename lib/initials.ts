// Generational suffixes that shouldn't become the second initial.
const SUFFIX = /^(jr|sr|ii|iii|iv|v)\.?$/i;
const FIRST_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/** "Edward Norton" → "EN", "Zendaya" → "Z", "Robert Downey Jr." → "RD",
 *  `"Weird Al" Yankovic` → "WY". Skips leading punctuation; NFC-normalizes so
 *  decomposed accents stay on their letter. Empty → "?". */
export function initials(name: string): string {
  const words = name
    .normalize("NFC")
    .trim()
    .split(/\s+/)
    .filter((w) => FIRST_LETTER_OR_DIGIT.test(w));
  if (words.length > 1 && SUFFIX.test(words[words.length - 1])) words.pop();
  if (words.length === 0) return "?";
  const letter = (w: string) => w.match(FIRST_LETTER_OR_DIGIT)?.[0] ?? "";
  const first = letter(words[0]);
  const last = words.length > 1 ? letter(words[words.length - 1]) : "";
  return (first + last).toLocaleUpperCase("en-US");
}
