// Pure: watch/providers → US-only domain object (DESIGN.md §5). Only
// results.US is read; every other region is dropped here, so it never reaches
// the page or the RSC payload.
import { tmdbImageUrl } from "./images";
import {
  ProviderSchema,
  UsWatchProvidersSchema,
  WatchProvidersEnvelopeSchema,
} from "./schemas";
import type { Provider, WatchProviders } from "./types";

/** Valid items, sorted by display_priority, deduped by name. */
function toProviders(items: readonly unknown[] | null | undefined): Provider[] {
  const seen = new Set<string>();
  return (items ?? [])
    .flatMap((x) => {
      const r = ProviderSchema.safeParse(x);
      return r.success ? [r.data] : [];
    })
    .sort((a, b) => a.display_priority - b.display_priority)
    .filter(
      (p) => !seen.has(p.provider_name) && Boolean(seen.add(p.provider_name)),
    )
    .map((p) => ({
      name: p.provider_name,
      logoUrl: tmdbImageUrl(p.logo_path),
      displayPriority: p.display_priority,
    }));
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
 * null when there's no US data at all (absent block, no US entry, or US with
 * no Stream/Rent/Buy providers). An invalid envelope calls onInvalid and
 * degrades to null, like the other sub-blocks.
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
    stream: toProviders(us.data.flatrate),
    rent: toProviders(us.data.rent),
    buy: toProviders(us.data.buy),
  };
  const empty =
    !providers.stream.length && !providers.rent.length && !providers.buy.length;
  return empty ? null : providers;
}
