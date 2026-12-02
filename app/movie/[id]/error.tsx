"use client";

// 5xx / 429 / network errors land here (DESIGN.md §4). Nothing is cached, so
// retry() re-fetches. Next 16.3+ prefers `retry` over `reset` for this.
import Link from "next/link";

export default function MovieError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 text-center">
      <h1 className="font-display text-4xl text-zinc-50">
        We couldn&apos;t load this movie
      </h1>
      <p className="mt-3 text-sm text-zinc-400">
        TMDB didn&apos;t respond as expected. It&apos;s usually temporary.
      </p>
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="h-11 rounded-full bg-zinc-50 px-6 text-sm font-medium text-bg outline-hidden hover:bg-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          Try again
        </button>
        <Link
          href="/"
          className="flex h-11 items-center rounded-full px-6 text-sm font-medium text-zinc-300 ring-1 ring-white/15 outline-hidden hover:text-white focus-visible:ring-2 focus-visible:ring-white/60"
        >
          Back to trending
        </Link>
      </div>
    </main>
  );
}
