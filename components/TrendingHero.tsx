import Link from "next/link";
import type { MovieSummary } from "@/lib/tmdb/types";
import { RatingValue } from "./RatingValue";
import { TmdbImage } from "./TmdbImage";

/** #1 of the period (day or week): full-bleed backdrop fading into the page. No trailer here,
 *  to avoid an extra request per movie on the home (D12). */
export function TrendingHero({
  movie,
  label,
}: {
  movie: MovieSummary;
  label: string;
}) {
  return (
    <section className="relative isolate flex min-h-[560px] items-end overflow-hidden sm:min-h-[640px] lg:h-[78vh] lg:max-h-[760px]">
      <div className="absolute inset-0 -z-10">
        <TmdbImage
          src={movie.backdropUrl}
          kind="backdrop"
          alt=""
          sizes="100vw"
          preload
          className="object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-bg/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-bg/90 via-bg/30 to-transparent" />
      </div>

      <div className="mx-auto w-full max-w-[1400px] px-5 pb-12 sm:px-8 sm:pb-16">
        <p className="text-xs font-medium tracking-[0.2em] text-accent uppercase">
          {label}
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[0.95] text-zinc-50 sm:text-7xl">
          {movie.title}
        </h1>
        <div className="mt-4 flex items-center gap-3 text-sm text-zinc-300">
          {movie.year && <span>{movie.year}</span>}
          {movie.year && (
            <span aria-hidden className="text-zinc-600">
              •
            </span>
          )}
          {movie.rating ? (
            <RatingValue rating={movie.rating} />
          ) : (
            <span>No ratings yet</span>
          )}
        </div>
        <p className="mt-4 line-clamp-2 max-w-xl text-base leading-relaxed text-zinc-300">
          {movie.overview || "No overview available."}
        </p>
        <Link
          href={`/movie/${movie.id}`}
          className="mt-7 inline-flex h-11 items-center rounded-full bg-zinc-50 px-6 text-sm font-medium text-bg outline-hidden transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          View details
        </Link>
      </div>
    </section>
  );
}
