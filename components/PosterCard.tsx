import Link from "next/link";
import type { MovieSummary } from "@/lib/tmdb/types";
import { RatingValue } from "./RatingValue";
import { TmdbImage } from "./TmdbImage";

const POSTER_SIZES =
  "(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw";

/** The poster is the card: no border, no shadow (D12). */
export function PosterCard({
  movie,
  rank,
  headingLevel = 2,
  prefetch,
}: {
  movie: MovieSummary;
  /** Trending position; omitted in search results (no ranking). */
  rank?: number;
  /** h3 when the grid sits under its own h2 (trending and search grids). */
  headingLevel?: 2 | 3;
  /** false for search results: prefetching each visible result would render
   *  (and call TMDB for) detail pages nobody opened. */
  prefetch?: boolean;
}) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <Link
      href={`/movie/${movie.id}`}
      prefetch={prefetch === false ? false : undefined}
      className="group block rounded-md outline-hidden"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-surface ring-white/40 transition duration-300 ease-out group-hover:scale-[1.03] group-hover:ring-1 group-focus-visible:scale-[1.03] group-focus-visible:ring-2 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
        {/* Decorative: the heading below names the link. */}
        <TmdbImage
          src={movie.posterUrl}
          kind="poster"
          alt=""
          sizes={POSTER_SIZES}
          className="object-cover"
        />
        {/* Top scrim keeps the rank and rating legible on light posters. */}
        {(rank !== undefined || movie.rating) && (
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/60 to-transparent"
          />
        )}
        {rank !== undefined && (
          <span
            aria-hidden
            className="absolute top-1.5 left-2.5 font-display text-3xl leading-none text-white/85 [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]"
          >
            {rank}
          </span>
        )}
        {movie.rating && (
          <RatingValue
            aria-hidden
            rating={movie.rating}
            className="absolute top-2 right-2 rounded-full bg-black/65 px-2 py-0.5 text-xs font-medium text-zinc-100 backdrop-blur-sm"
          />
        )}
      </div>
      {/* Accessible name reads "Rank 2, Title, 2026, rated 8.4 out of 10":
          the visual rank and rating badges above are aria-hidden. */}
      <Heading className="mt-3 line-clamp-1 text-sm font-medium text-zinc-100 group-hover:text-white">
        {rank !== undefined && <span className="sr-only">Rank {rank}, </span>}
        {movie.title}
      </Heading>
      <p className="mt-0.5 text-xs text-zinc-400">
        {movie.year ?? "TBA"}
        <span className="sr-only">
          {movie.rating
            ? `, rated ${movie.rating.average.toFixed(1)} out of 10`
            : ", no ratings yet"}
        </span>
      </p>
    </Link>
  );
}
