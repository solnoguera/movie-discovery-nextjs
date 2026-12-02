import type { MovieSummary } from "@/lib/tmdb/types";
import { PosterCard } from "./PosterCard";

/** "More like this": TMDB recommendations in the same poster grid, without
 *  ranking. Not rendered when TMDB has none. */
export function RecommendationsSection({ movies }: { movies: MovieSummary[] }) {
  if (movies.length === 0) return null;
  return (
    <section aria-labelledby="recommendations-heading" className="mt-16">
      <h2
        id="recommendations-heading"
        className="mb-6 font-display text-3xl text-zinc-50"
      >
        More like this
      </h2>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {movies.map((movie) => (
          <li key={movie.id}>
            <PosterCard movie={movie} headingLevel={3} />
          </li>
        ))}
      </ul>
    </section>
  );
}
