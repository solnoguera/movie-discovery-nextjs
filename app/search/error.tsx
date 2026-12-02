"use client";

// Unexpected errors on /search only (D16): classified TMDB failures are shown
// inline by SearchResults. retry() re-fetches the segment; in Next 16.3+
// reset() would only re-render without re-fetching.
export default function SearchError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-5 pt-24 text-center">
      <h1 className="font-display text-4xl text-zinc-50">
        Search is unavailable right now.
      </h1>
      <p className="mt-3 text-sm text-zinc-400">Please try again.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-8 h-11 rounded-full bg-zinc-50 px-6 text-sm font-medium text-bg outline-hidden hover:bg-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        Try again
      </button>
    </main>
  );
}
