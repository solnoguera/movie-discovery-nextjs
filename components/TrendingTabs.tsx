"use client";

// Today / This week segmented control (D12). Two real links, so it works
// without JS; usePathname is resolved at prerender time, so aria-current and
// the active style are in the static HTML. Hidden outside the trending pages.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { TrendingPath } from "@/lib/navigation";

const TABS: { href: TrendingPath; label: string }[] = [
  { href: "/", label: "Today" },
  { href: "/week", label: "This week" },
];

export function TrendingTabs() {
  const pathname = usePathname();
  if (!TABS.some((tab) => tab.href === pathname)) return null;

  return (
    <nav aria-label="Trending period">
      <ul className="flex rounded-full bg-black/45 p-1 ring-1 ring-white/10 backdrop-blur-md">
        {TABS.map((tab) => {
          const active = tab.href === pathname;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                  active
                    ? "bg-accent text-bg"
                    : "text-zinc-300 hover:text-white"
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
