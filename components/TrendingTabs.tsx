"use client";

// Today / This week segmented control (D12). Two real links, so it works
// without JS; usePathname is resolved at prerender time, so aria-current and
// the active style are in the static HTML. Shown only on / and /week.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeTrendingPath, type TrendingPath } from "@/lib/navigation";

const TABS: { href: TrendingPath; label: string }[] = [
  { href: "/", label: "Today" },
  { href: "/week", label: "This week" },
];

export function TrendingTabs() {
  const active = activeTrendingPath(usePathname());
  if (!active) return null;

  return (
    <nav aria-label="Trending period" className="shrink-0">
      {/* bg-black/65 keeps the inactive label ≥ 4.5:1 even over a bright backdrop. */}
      <ul className="flex rounded-full bg-black/65 p-1 ring-1 ring-white/10 backdrop-blur-md">
        {TABS.map((tab) => {
          const current = tab.href === active;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={`block rounded-full px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-white/70 sm:px-3.5 sm:text-sm ${
                  current
                    ? "bg-accent text-bg forced-colors:underline forced-colors:underline-offset-4"
                    : "text-zinc-100 hover:text-white"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
