import { TrendingView } from "@/components/TrendingView";
import { getTrending } from "@/lib/tmdb";

// Static, prerendered at build, ISR every hour (DESIGN.md §2). Must not read
// cookies(), headers() or searchParams, or the route turns dynamic.
export const revalidate = 3600;

export default async function Home() {
  const movies = await getTrending("day");
  return (
    <TrendingView movies={movies} heroLabel="#1 trending today" path="/" />
  );
}
