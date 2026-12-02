import type { TrendingPath } from "@/lib/navigation";
import type { MovieSummary } from "@/lib/tmdb/types";
import { PosterCard } from "./PosterCard";
import { RecordListPath } from "./RecordListPath";
import { TrendingHero } from "./TrendingHero";

/** Hero (#1) + poster grid (#2–#20). Shared by `/` and `/week`. */
export function TrendingView({
  movies,
  heroLabel,
  path,
}: {
  movies: MovieSummary[];
  heroLabel: string;
  /** This tab's path, remembered for the detail page's Back link (D13). */
  path: TrendingPath;
}) {
  if (movies.length === 0) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-5">
        <RecordListPath path={path} />
        <p className="text-zinc-400">No trending movies right now.</p>
      </main>
    );
  }

  const [hero, ...rest] = movies;
  return (
    <main>
      <RecordListPath path={path} />
      <TrendingHero movie={hero} label={heroLabel} />
      {rest.length > 0 && (
        <section
          aria-labelledby="more-trending"
          className="mx-auto max-w-[1400px] px-5 pt-4 pb-8 sm:px-8"
        >
          <h2 id="more-trending" className="sr-only">
            More trending {path === "/week" ? "this week" : "today"}
          </h2>
          <ol
            start={2}
            className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
          >
            {rest.map((movie, i) => (
              <li key={movie.id}>
                <PosterCard
                  movie={movie}
                  rank={movie.rank ?? i + 2}
                  headingLevel={3}
                />
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
