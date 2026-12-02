/** "Edward Norton" → "EN", "Zendaya" → "Z", "Hélène de Fougerolles" → "HF".
 *  Uses code points so accented and non-Latin names don't split surrogates. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = Array.from(words[0])[0] ?? "";
  const last =
    words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? "") : "";
  return (first + last).toLocaleUpperCase("en-US");
}
