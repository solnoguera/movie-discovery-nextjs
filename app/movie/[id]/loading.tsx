// Skeleton matching MovieDetailView's layout, shown while an uncached movie
// is generated on its first visit.
export default function MovieLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading movie"
      className="animate-pulse motion-reduce:animate-none"
    >
      <p role="status" className="sr-only">
        Loading movie…
      </p>
      <div className="bg-surface h-[42vh] min-h-[300px] sm:h-[56vh] lg:max-h-[620px]" />
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
        <div className="-mt-32 flex flex-col gap-8 sm:-mt-40 md:flex-row md:items-end md:gap-10">
          <div className="aspect-[2/3] w-40 shrink-0 rounded-lg bg-zinc-800 sm:w-56 lg:w-64" />
          <div className="flex-1 space-y-4 pb-1">
            <div className="h-12 w-3/4 max-w-xl rounded bg-zinc-800" />
            <div className="h-4 w-1/2 max-w-sm rounded bg-zinc-800/80" />
          </div>
        </div>
        <div className="mt-12 max-w-prose space-y-3">
          <div className="h-4 rounded bg-zinc-800/80" />
          <div className="h-4 rounded bg-zinc-800/80" />
          <div className="h-4 w-2/3 rounded bg-zinc-800/80" />
        </div>
      </div>
    </main>
  );
}
