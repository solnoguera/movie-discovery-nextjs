"use client";

// "← Back" (D13). A real link to "/" so it works without JS and for direct
// visits. After in-app navigation, router.back() returns to the exact entry
// (/ or /week) and Next restores its scroll position.
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { hasInAppHistory } from "@/lib/navigation";

export function BackLink({ className = "" }: { className?: string }) {
  const router = useRouter();

  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    // Let modified clicks (new tab/window) behave like a normal link.
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (!hasInAppHistory()) return;
    event.preventDefault();
    router.back();
  }

  return (
    <Link
      href="/"
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full bg-black/45 px-3.5 text-sm font-medium text-zinc-100 ring-1 ring-white/10 backdrop-blur-md transition-colors outline-none hover:bg-black/65 focus-visible:ring-2 focus-visible:ring-white/60 ${className}`}
    >
      <span aria-hidden>←</span> Back
    </Link>
  );
}
