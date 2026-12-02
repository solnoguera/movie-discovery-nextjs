"use client";

// Search input (D16). Without JS it's a plain GET form (Enter → /search?q=…).
// With JS, typing replaces the URL after 300 ms inside a transition, so the
// page re-renders on the server while the input stays responsive. The URL
// keeps what the user typed; normalization only happens when calling TMDB.
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { searchListPath } from "@/lib/navigation";
import { useSearchPending } from "./SearchPending";

const DEBOUNCE_MS = 300;

export function SearchForm({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const { isPending, startTransition } = useSearchPending();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // The page isn't remounted when only ?q= changes (header link, browser
  // back/forward), so follow external URL changes. Our own navigations
  // record what they send in `synced` first, so a slower URL update never
  // overwrites what the user kept typing.
  const urlQuery = useSearchParams().get("q") ?? "";
  const [synced, setSynced] = useState(initialQuery);
  if (urlQuery !== synced) {
    setSynced(urlQuery);
    setValue(urlQuery);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function navigate(query: string) {
    clearTimeout(timer.current);
    const href = query.trim() ? searchListPath(query) : "/search";
    setSynced(query.trim() ? query.toWellFormed() : "");
    startTransition(() => router.replace(href, { scroll: false }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(value);
  }

  return (
    <form
      method="get"
      action="/search"
      role="search"
      onSubmit={onSubmit}
      className="relative mt-6 max-w-2xl"
    >
      <label htmlFor="search-q" className="sr-only">
        Search movies by title
      </label>
      <svg
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-zinc-500"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        aria-hidden
      >
        <circle cx="9" cy="9" r="5.5" />
        <path d="m13.2 13.2 3.8 3.8" strokeLinecap="round" />
      </svg>
      <input
        id="search-q"
        type="search"
        name="q"
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          setValue(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => navigate(next), DEBOUNCE_MS);
        }}
        autoFocus
        autoComplete="off"
        maxLength={100}
        placeholder="Search movies by title"
        className="h-14 w-full rounded-full bg-surface pr-28 pl-12 text-base text-zinc-100 ring-1 ring-white/10 outline-hidden placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-white/60"
      />
      {isPending && (
        // Visual only: the live region announces the outcome.
        <span
          aria-hidden
          className="absolute top-1/2 right-5 -translate-y-1/2 text-sm text-zinc-400"
        >
          Searching…
        </span>
      )}
    </form>
  );
}
