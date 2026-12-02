import { initials } from "@/lib/initials";
import type { Provider, WatchProviders } from "@/lib/tmdb/types";
import { TmdbImage } from "./TmdbImage";

const GROUPS = [
  { key: "stream", label: "Stream" },
  { key: "rent", label: "Rent" },
  { key: "buy", label: "Buy" },
] as const;

/** "Where to watch", US only (DESIGN.md §5). Empty groups aren't rendered;
 *  no US data → a single empty-state line. JustWatch attribution is required
 *  by TMDB's terms for this data and stays visible. */
export function WatchProvidersSection({
  providers,
}: {
  providers: WatchProviders | null;
}) {
  return (
    <section aria-labelledby="watch-heading" className="mt-16">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="watch-heading" className="font-display text-3xl text-zinc-50">
          Where to watch <span className="text-zinc-500">in the US</span>
        </h2>
        <p className="text-xs text-zinc-400">
          Powered by{" "}
          <a
            href="https://www.justwatch.com"
            className="font-medium text-zinc-200 underline-offset-2 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-white/60"
          >
            JustWatch
          </a>
        </p>
      </div>

      {providers ? (
        <>
          <dl className="space-y-5">
            {GROUPS.map(({ key, label }) =>
              providers[key].length ? (
                <div
                  key={key}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6"
                >
                  <dt className="w-16 shrink-0 text-xs font-medium tracking-[0.2em] text-zinc-400 uppercase">
                    {label}
                  </dt>
                  <dd>
                    <ul className="flex flex-wrap gap-3">
                      {providers[key].map((provider) => (
                        <li key={provider.name}>
                          <ProviderLogo provider={provider} />
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null,
            )}
          </dl>
          {providers.link && (
            <a
              href={providers.link}
              className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-zinc-200 underline-offset-4 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-white/60"
            >
              See all options <span aria-hidden>→</span>
            </a>
          )}
        </>
      ) : (
        <p className="text-sm text-zinc-400">
          Not available to stream in the US.
        </p>
      )}
    </section>
  );
}

function ProviderLogo({ provider }: { provider: Provider }) {
  return (
    <div
      className="relative h-12 w-12 overflow-hidden rounded-xl bg-surface ring-1 ring-white/10"
      title={provider.name}
    >
      <TmdbImage
        src={provider.logoUrl}
        kind="logo"
        alt={provider.name}
        sizes="48px"
        className="object-cover"
        fallback={
          <span
            role="img"
            aria-label={provider.name}
            className="absolute inset-0 flex items-center justify-center text-xs font-medium text-zinc-300"
          >
            {initials(provider.name)}
          </span>
        }
      />
    </div>
  );
}
