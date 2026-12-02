import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MovieDetailView } from "@/components/MovieDetailView";
import { getMovie } from "@/lib/tmdb";

// On-demand ISR (DESIGN.md §2): nothing prebuilt, generated on first visit,
// revalidated every 6 h. Must not read cookies(), headers() or searchParams.
export const revalidate = 21600;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: PageProps<"/movie/[id]">): Promise<Metadata> {
  const movie = await getMovie((await params).id);
  if (!movie) return { title: "Movie not found" };
  return {
    title: movie.year ? `${movie.title} (${movie.year})` : movie.title,
    description: movie.overview.slice(0, 160) || undefined,
  };
}

export default async function MoviePage({ params }: PageProps<"/movie/[id]">) {
  // getMovie validates the id (D7) and returns null for non-canonical ids and
  // TMDB 404s; upstream failures throw to error.tsx.
  const movie = await getMovie((await params).id);
  if (!movie) notFound();
  return <MovieDetailView movie={movie} />;
}
