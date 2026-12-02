import type { MovieSummary } from "@/lib/tmdb/types";
import { PosterCard } from "./PosterCard";
import { TrendingHero } from "./TrendingHero";

/** Hero (#1) + poster grid (#2–#20). Shared by `/` and, later, `/week`. */
export function TrendingView({
  movies,
  heroLabel,
}: {
  movies: MovieSummary[];
  heroLabel: string;
}) {
  if (movies.length === 0) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-5">
        <p className="text-zinc-400">No trending movies right now.</p>
      </main>
    );
  }

  const [hero, ...rest] = movies;
  return (
    <main>
      <TrendingHero movie={hero} label={heroLabel} />
      {rest.length > 0 && (
        <section
          aria-label="More trending movies"
          className="mx-auto max-w-[1400px] px-5 pt-4 pb-8 sm:px-8"
        >
          <ol
            start={2}
            className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
          >
            {rest.map((movie, i) => (
              <li key={movie.id}>
                <PosterCard movie={movie} rank={i + 2} />
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
