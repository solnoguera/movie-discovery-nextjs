import type { MovieDetail } from "@/lib/tmdb/types";
import { BackLink } from "./BackLink";
import { CastList } from "./CastList";
import { RatingValue } from "./RatingValue";
import { RecommendationsSection } from "./RecommendationsSection";
import { ReviewsSection } from "./ReviewsSection";
import { TmdbImage } from "./TmdbImage";
import { TrailerPlayer } from "./TrailerPlayer";
import { WatchProvidersSection } from "./WatchProvidersSection";

const DETAIL_POSTER_SIZES =
  "(min-width: 1024px) 256px, (min-width: 640px) 224px, 160px";

/** D13: backdrop if there is one; else the poster blurred and enlarged; else a
 *  short plain block so the title doesn't sit under 56vh of black. */
function HeroBackground({ movie }: { movie: MovieDetail }) {
  const hasImage = Boolean(movie.backdropUrl || movie.posterUrl);
  return (
    <div
      className={`relative isolate overflow-hidden ${
        hasImage
          ? "h-[42vh] min-h-[300px] sm:h-[56vh] lg:max-h-[620px]"
          : "h-[248px] bg-surface sm:h-[280px]"
      }`}
    >
      {movie.backdropUrl ? (
        <TmdbImage
          src={movie.backdropUrl}
          kind="backdrop"
          alt=""
          sizes="100vw"
          preload
          className="object-cover object-top"
        />
      ) : movie.posterUrl ? (
        // Same `sizes` as the foreground poster: the browser picks the same
        // candidate and reuses the (preloaded) file, so the blur costs no bytes.
        <TmdbImage
          src={movie.posterUrl}
          kind="poster"
          alt=""
          sizes={DETAIL_POSTER_SIZES}
          className="scale-125 object-cover opacity-60 blur-3xl"
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-bg/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-bg/70 via-transparent to-transparent" />
    </div>
  );
}

function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

/** D12: backdrop with the hero gradient, poster overlapping its bottom edge,
 *  title in the display serif. */
export function MovieDetailView({ movie }: { movie: MovieDetail }) {
  const meta = [
    movie.year ? String(movie.year) : null,
    movie.runtimeMinutes ? formatRuntime(movie.runtimeMinutes) : null,
    movie.genres.length ? movie.genres.join(", ") : null,
  ].filter(Boolean);

  return (
    <main className="relative">
      <HeroBackground movie={movie} />

      {/* Below the header row, over the hero. */}
      <div className="absolute inset-x-0 top-[72px] z-10">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <BackLink />
        </div>
      </div>

      <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
        <div className="-mt-32 flex flex-col gap-8 sm:-mt-40 md:flex-row md:items-end md:gap-10">
          <div className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-lg bg-surface shadow-2xl ring-1 shadow-black/60 ring-white/10 sm:w-56 lg:w-64">
            <TmdbImage
              src={movie.posterUrl}
              kind="poster"
              alt={`${movie.title} poster`}
              sizes={DETAIL_POSTER_SIZES}
              preload
              className="object-cover"
            />
          </div>

          <div className="min-w-0 pb-1">
            <h1 className="font-display text-5xl leading-[0.95] text-zinc-50 sm:text-6xl lg:text-7xl">
              {movie.title}
            </h1>
            {movie.originalTitle && (
              <p
                lang={movie.originalLanguage ?? undefined}
                className="mt-2 text-sm text-zinc-400 italic"
              >
                {movie.originalTitle}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-300">
              {meta.map((item, i) => (
                <span key={i} className="flex items-center gap-3">
                  {i > 0 && (
                    <span aria-hidden className="text-zinc-600">
                      •
                    </span>
                  )}
                  {item}
                </span>
              ))}
            </div>
            <div className="mt-3 text-sm text-zinc-300">
              {movie.rating ? (
                <span className="inline-flex items-center gap-2">
                  <RatingValue
                    rating={movie.rating}
                    className="text-base font-medium text-zinc-50"
                  />
                  <span className="text-zinc-400">
                    {movie.rating.count.toLocaleString("en-US")}{" "}
                    {movie.rating.count === 1 ? "vote" : "votes"}
                  </span>
                </span>
              ) : (
                <span className="text-zinc-400">No ratings yet</span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          <section aria-labelledby="overview-heading">
            {movie.tagline && (
              <p className="font-display text-2xl text-zinc-200 italic">
                {movie.tagline}
              </p>
            )}
            <h2 id="overview-heading" className="sr-only">
              Overview
            </h2>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-zinc-300">
              {movie.overview || "No overview available."}
            </p>
            {movie.directors.length > 0 && (
              <p className="mt-6 text-sm text-zinc-400">
                Directed by{" "}
                <span className="text-zinc-100">
                  {movie.directors.join(", ")}
                </span>
              </p>
            )}
          </section>

          {movie.trailer && (
            <section aria-labelledby="trailer-heading">
              <h2
                id="trailer-heading"
                className="mb-4 text-xs font-medium tracking-[0.2em] text-zinc-400 uppercase"
              >
                {movie.trailer.type}
              </h2>
              <TrailerPlayer trailer={movie.trailer} movieTitle={movie.title} />
            </section>
          )}
        </div>

        <WatchProvidersSection providers={movie.watchProviders} />

        {movie.cast.length > 0 && (
          <section aria-labelledby="cast-heading" className="mt-16">
            <h2
              id="cast-heading"
              className="mb-6 font-display text-3xl text-zinc-50"
            >
              Top cast
            </h2>
            <CastList cast={movie.cast} />
          </section>
        )}

        <ReviewsSection reviews={movie.reviews} />

        <RecommendationsSection movies={movie.recommendations} />
      </div>
    </main>
  );
}
