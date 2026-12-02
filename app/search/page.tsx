import type { Metadata } from "next";
import { Announce } from "@/components/Announce";
import { RecordListPath } from "@/components/RecordListPath";
import { SearchForm } from "@/components/SearchForm";
import { PendingArea, SearchPendingProvider } from "@/components/SearchPending";
import { SEARCH_STATUS_ID, SearchResults } from "@/components/SearchResults";
import { searchListPath } from "@/lib/navigation";
import { toSearchQuery } from "@/lib/tmdb";

// Dynamic by design (DESIGN.md §1–§2): reads searchParams, never cached.
// No Suspense around the results: they render in this Server Component, so
// they arrive visible in the HTML without JS. With JS, the form's transition
// keeps the previous results on screen (dimmed) until the new ones are ready.

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/search">): Promise<Metadata> {
  const typed = firstParam((await searchParams).q).trim();
  return {
    title: typed
      ? `Search: ${Array.from(typed).slice(0, 100).join("")}`
      : "Search",
    // Result pages are thin, infinite and change constantly: keep them out
    // of search engines (links on them can still be followed).
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({
  searchParams,
}: PageProps<"/search">) {
  const raw = firstParam((await searchParams).q);
  const query = toSearchQuery(raw);

  return (
    <main className="mx-auto max-w-[1400px] px-5 pt-24 pb-8 sm:px-8 sm:pt-28">
      <RecordListPath path={searchListPath(raw)} />
      <h1 className="font-display text-5xl text-zinc-50">Search</h1>
      <SearchPendingProvider>
        <SearchForm initialQuery={raw} />
        {/* Persistent live region: results write into it (Announce). */}
        <p id={SEARCH_STATUS_ID} aria-live="polite" className="sr-only" />
        <PendingArea>
          {query ? (
            <SearchResults typed={raw.trim()} />
          ) : (
            <>
              <Announce text="" regionId={SEARCH_STATUS_ID} />
              <p className="mt-10 text-zinc-400">
                Search for a movie by title.
              </p>
            </>
          )}
        </PendingArea>
      </SearchPendingProvider>
    </main>
  );
}
