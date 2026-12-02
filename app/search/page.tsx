import type { Metadata } from "next";
import { Suspense } from "react";
import { Announce } from "@/components/Announce";
import { RecordListPath } from "@/components/RecordListPath";
import { SearchForm } from "@/components/SearchForm";
import {
  SEARCH_STATUS_ID,
  SearchResults,
  SearchResultsSkeleton,
} from "@/components/SearchResults";
import { searchListPath } from "@/lib/navigation";
import { toSearchQuery } from "@/lib/tmdb";

// Dynamic by design (DESIGN.md §1–§2): reads searchParams, never cached.

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/search">): Promise<Metadata> {
  const typed = firstParam((await searchParams).q).trim();
  return {
    title: typed ? `Search: ${typed}` : "Search",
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
      <SearchForm initialQuery={raw} />
      {/* Persistent live region: results write into it (Announce). */}
      <p id={SEARCH_STATUS_ID} aria-live="polite" className="sr-only" />
      {query ? (
        <Suspense key={query} fallback={<SearchResultsSkeleton />}>
          <SearchResults query={query} typed={raw.trim()} />
        </Suspense>
      ) : (
        <>
          <Announce text="" regionId={SEARCH_STATUS_ID} />
          <p className="mt-10 text-zinc-400">Search for a movie by title.</p>
        </>
      )}
    </main>
  );
}
