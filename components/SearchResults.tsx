import { searchListPath } from "@/lib/navigation";
import { searchMovies, TmdbUpstreamError, type MovieList } from "@/lib/tmdb";
import { Announce } from "./Announce";
import { PosterCard } from "./PosterCard";

export const SEARCH_STATUS_ID = "search-status";
export const SEARCH_UNAVAILABLE = "Search is unavailable right now.";

/**
 * Server component: one no-store TMDB request per query (D16). A classified
 * TMDB failure is shown inline instead of thrown: /search is never cached, so
 * there's no ISR entry to protect (the reason other pages throw), and keeping
 * the form and the typed text is better than replacing the page. Anything
 * unexpected still throws to app/search/error.tsx.
 */
export async function SearchResults({
  query,
  typed,
}: {
  query: string;
  typed: string;
}) {
  let list: MovieList;
  try {
    list = await searchMovies(query);
  } catch (error) {
    if (!(error instanceof TmdbUpstreamError)) throw error;
    return (
      <div className="mt-10">
        <Announce text={SEARCH_UNAVAILABLE} regionId={SEARCH_STATUS_ID} />
        <p className="text-zinc-300">{SEARCH_UNAVAILABLE}</p>
        {/* A real link to the same URL: retries without JS too. */}
        <a
          href={searchListPath(typed)}
          className="mt-4 inline-flex h-10 items-center rounded-full bg-zinc-50 px-5 text-sm font-medium text-bg outline-hidden hover:bg-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          Try again
        </a>
      </div>
    );
  }

  const { movies, totalResults } = list;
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
