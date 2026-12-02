import { searchMovies } from "@/lib/tmdb";
import { Announce } from "./Announce";
import { PosterCard } from "./PosterCard";

export const SEARCH_STATUS_ID = "search-status";

/** Server component: one no-store TMDB request per query (D16). */
export async function SearchResults({
  query,
  typed,
}: {
  query: string;
  typed: string;
}) {
  const { movies, totalResults } = await searchMovies(query);

  if (movies.length === 0) {
    const message = `No movies found for “${typed}”.`;
    return (
      <>
        <Announce text={message} regionId={SEARCH_STATUS_ID} />
        <p className="mt-10 text-zinc-400">{message}</p>
      </>
    );
  }

  const status =
    totalResults > movies.length
      ? `Showing ${movies.length} of ${totalResults.toLocaleString("en-US")} results`
      : `${movies.length} ${movies.length === 1 ? "result" : "results"}`;

  return (
    <section aria-labelledby="results-heading" className="mt-10">
      <Announce text={status} regionId={SEARCH_STATUS_ID} />
      <h2 id="results-heading" className="sr-only">
        Results for “{typed}”
      </h2>
      <p className="mb-6 text-sm text-zinc-400">{status}</p>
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

export function SearchResultsSkeleton() {
  return (
    <div aria-hidden className="mt-10 animate-pulse motion-reduce:animate-none">
      <div className="mb-6 h-4 w-48 rounded bg-zinc-800" />
      <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i}>
            <div className="aspect-[2/3] rounded-md bg-surface" />
            <div className="mt-3 h-3.5 w-3/4 rounded bg-zinc-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
