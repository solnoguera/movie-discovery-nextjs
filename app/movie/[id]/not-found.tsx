import Link from "next/link";

export default function MovieNotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 text-center">
      <h1 className="font-display text-4xl text-zinc-50">Movie not found</h1>
      <p className="mt-3 text-sm text-zinc-400">
        This movie doesn&apos;t exist on TMDB, or the link is wrong.
      </p>
      <Link
        href="/"
        className="mt-8 flex h-11 items-center rounded-full bg-zinc-50 px-6 text-sm font-medium text-bg outline-hidden hover:bg-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        Back to trending
      </Link>
    </main>
  );
}
