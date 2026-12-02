"use client";

// "← Back" (D13): always a plain link to the last list seen (a trending tab or
// a search), or "/". Never leaves the site and works without JS. Trade-off: it
// doesn't restore the scroll position (the browser's own Back button does).
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { backLabel, getLastListPath, type ListPath } from "@/lib/navigation";

// The value can't change while the detail page is mounted, so there's nothing
// to subscribe to. The server snapshot is "/"; after hydration React re-reads
// the client value without a hydration mismatch.
const subscribe = () => () => {};
const getServerSnapshot = (): ListPath => "/";

export function BackLink({ className = "" }: { className?: string }) {
  const href = useSyncExternalStore(
    subscribe,
    getLastListPath,
    getServerSnapshot,
  );

  return (
    <Link
      href={href}
      aria-label={backLabel(href)}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full bg-black/45 px-3.5 text-sm font-medium text-zinc-100 ring-1 ring-white/10 outline-hidden backdrop-blur-md transition-colors hover:bg-black/65 focus-visible:ring-2 focus-visible:ring-white/60 ${className}`}
    >
      <span aria-hidden>←</span> Back
    </Link>
  );
}
