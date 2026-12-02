// Block 0 placeholder, replaced by the trending grid in block 1.
// The side-effect import runs the env check, so the build fails without the
// token and the first Vercel deploy already exercises it.
import "@/lib/tmdb/env";

export const revalidate = 3600;

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <p className="text-zinc-500">Movie discovery — coming soon</p>
    </main>
  );
}
