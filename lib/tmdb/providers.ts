// Pure: watch/providers → US-only domain object (DESIGN.md §5, D14). Only
// results.US is read; every other region is dropped here, so it never reaches
// the page or the RSC payload.
import { tmdbImageUrl } from "./images";
import {
  ProviderSchema,
  UsWatchProvidersSchema,
  WatchProvidersEnvelopeSchema,
} from "./schemas";
import type { Provider, WatchProviders } from "./types";
import { validItems } from "./validate";

type GroupKey = Exclude<keyof WatchProviders, "link">;

/** Display order: options with no extra payment first (D14). */
export const PROVIDER_GROUPS: readonly { key: GroupKey; label: string }[] = [
  { key: "stream", label: "Stream" },
  { key: "free", label: "Free" },
  { key: "ads", label: "Free with ads" },
  { key: "rent", label: "Rent" },
  { key: "buy", label: "Buy" },
];

/** TMDB's key for each domain group. */
const TMDB_KEY: Record<GroupKey, "flatrate" | "free" | "ads" | "rent" | "buy"> =
  {
    stream: "flatrate",
    free: "free",
    ads: "ads",
    rent: "rent",
    buy: "buy",
  };

/** Absent → []. Not an array, or items present but none valid → [] + onInvalid.
 *  Valid items are sorted by display_priority and deduped by name. */
function toProviders(group: unknown, onInvalid: () => void): Provider[] {
  if (group === undefined || group === null) return [];
  if (!Array.isArray(group)) {
    onInvalid();
    return [];
  }
  const sorted = validItems(group, ProviderSchema, onInvalid).sort(
    (a, b) => a.display_priority - b.display_priority,
  );

  const byName = new Map<string, Provider>();
  for (const p of sorted) {
    if (byName.has(p.provider_name)) continue; // keep the highest-priority copy
    byName.set(p.provider_name, {
      name: p.provider_name,
      logoUrl: tmdbImageUrl(p.logo_path),
      displayPriority: p.display_priority,
    });
  }
  return [...byName.values()];
}

/** Only https links leave TMDB's data as an href (no javascript: URLs). */
function safeLink(link: string | null | undefined): string | null {
  if (!link) return null;
  try {
    return new URL(link).protocol === "https:" ? link : null;
  } catch {
    return null;
  }
}

/**
 * null when there's no US data (absent block, no US entry, or all five groups
 * empty): only then the page says "Not available to stream in the US."
 * An invalid envelope, US entry or group calls onInvalid, so a contract change
 * is logged instead of silently becoming "not available".
 */
export function parseUsProviders(
  block: unknown,
  onInvalid: () => void,
): WatchProviders | null {
  if (block === undefined || block === null) return null;
  const envelope = WatchProvidersEnvelopeSchema.safeParse(block);
  if (!envelope.success) {
    onInvalid();
    return null;
  }
  if (envelope.data.results.US === undefined) return null;

  const us = UsWatchProvidersSchema.safeParse(envelope.data.results.US);
  if (!us.success) {
    onInvalid();
    return null;
  }

  const providers: WatchProviders = {
    link: safeLink(us.data.link),
    stream: [],
    free: [],
    ads: [],
    rent: [],
    buy: [],
  };
  for (const { key } of PROVIDER_GROUPS)
    providers[key] = toProviders(us.data[TMDB_KEY[key]], onInvalid);

  return PROVIDER_GROUPS.some(({ key }) => providers[key].length > 0)
    ? providers
    : null;
}
