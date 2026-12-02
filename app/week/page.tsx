import type { Metadata } from "next";
import { TrendingView } from "@/components/TrendingView";
import { getTrending } from "@/lib/tmdb";

// Same cache profile as the home: static, prerendered at build, ISR every
// hour (DESIGN.md §2). A separate route instead of ?window=week keeps both
// static.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Trending this week",
  description: "The movies everyone is watching this week, powered by TMDB.",
};

export default async function Week() {
  const movies = await getTrending("week");
  return (
    <TrendingView
      movies={movies}
      heroLabel="#1 trending this week"
      path="/week"
    />
  );
}
