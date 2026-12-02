# DESIGN.md — TMDB Movie Discovery (Ordinal take-home)

> **TL;DR.** Next.js Server Components call TMDB from a `server-only` module, with no API of our own. `/` and `/week` are static with ISR (1 h), movie pages are generated on first visit (ISR 6 h) and search is dynamic and uncached. TMDB responses are classified before caching (an upstream error is never cached) and validated with zod into domain types, so a broken sub-block degrades to empty instead of breaking the page. Shipped scope and later revisions are recorded in [DECISIONS.md](./DECISIONS.md). _[revised during build · AI-drafted, candidate-approved]_

Design brief written before coding. Each decision opens with my rationale, then the choice, the main alternative I dropped and the known limitations. Anything marked **Next step** is designed here but not part of the shipped version.

**How to read the labels.** Unlabeled text is my original brief. Text marked _[revised during build · AI-drafted, candidate-approved]_ was written during implementation by the AI and approved by me. Quotes marked _(translated)_ are my own words, translated from Spanish, including later decisions. Each decision's origin is also in [DECISIONS.md](./DECISIONS.md).

**Stack:** Next.js (App Router), React, TypeScript, Tailwind, zod, Vercel.
**Data:** TMDB API v4 read token, `en-US`, region `US`.

---

## 1. Data flow: Server Components, no API layer of our own

**My rationale**

> Server Components call TMDB from a `server-only` module; shareable state lives in the URL. The home and `/week` are static (ISR 1 h) and search is dynamic at `/search`, with no API layer of our own because the client never requests data directly. Accepted limit: every search goes through the server and there's no per-IP rate limiting; mitigated by validating `q`/`id` and not caching searches.

_(Translated literally from my original Spanish. Search ships as block 6c, see §7.)_

_[revised during build · AI-drafted, candidate-approved]_ _Search, as built:_ results render directly in the `/search` Server Component (no Suspense), so they arrive visible in the HTML without JS; with JS, the form's `useTransition` keeps the previous results on screen, dimmed, with "Searching…" next to the input. TMDB failures are shown inline (see §4).

**Choice**

- Server Components call TMDB directly through `lib/tmdb/`. Its public entry (`index.ts`) and everything that touches the token (`client.ts`, `env.ts`) start with `import "server-only"`, so importing them from a client component breaks the build (§3). _[revised during build · AI-drafted, candidate-approved]_
- The token lives in `TMDB_READ_TOKEN`. It has no `NEXT_PUBLIC_` prefix, so it never reaches the bundle.
- Shareable state lives in the URL. The day/week toggle is a route (`/` and `/week`), not a query param.
- Client components: only the trailer (thumbnail first, iframe on click) and `TmdbImage` (because of `onError`).
  _[revised during build · AI-drafted, candidate-approved]_ Client components only where the browser is needed: interactivity (trailer, search form, pending state), function props (`TmdbImage` loader/`onError`, review avatars), `usePathname` (tabs, search link), module-state navigation (Back link, list recorder), the live-region writer and the `error.tsx` boundaries. Pages and data access stay Server Components.

**Alternatives dropped**

- **tRPC:** its value is end-to-end types between client and server, but here the client never asks for data, because Server Components already get typed objects from `lib/tmdb`. For three reads it would be ceremony. `lib/tmdb` functions are shaped like procedures (zod input, typed output), so moving to tRPC would be mechanical. **It comes in** with the first client-side read or mutation, for example a watchlist synced to a backend or infinite scroll with React Query.
- **Route handlers + React Query:** only worth it if search needed client cache, optimistic results or very smooth infinite scroll.
- **Server Actions for search:** rejected. They're meant for mutations: they use POST, aren't cached and don't put the query in the URL.

**Known limitations**

- Each search costs an extra round-trip through the Next server.
- No per-IP rate limiting. Real rate limiting needs an external store (Upstash/KV) in serverless. The blast radius is a free key's quota, not data or money, and the home and detail keep working from cache. → **Next step:** rate limit in middleware. Debounced typing makes one request per pause, and the server finishes the TMDB call even for superseded keystrokes; trailing-space or case-only edits also refetch the same normalized query (accepted with the rest of this limit, D16).

---

## 2. Rendering and caching

**My rationale**

> /movie/[id] is generated on demand with ISR (revalidate = 6 h, nothing prebuilt) from a single append_to_response request with en-US and region US. One TTL is enough because the most staleness-sensitive data (watch providers) changes over days. TMDB 5xx/429 responses throw instead of being cached, so if TMDB goes down the last good version keeps being served. Accepted limit: a movie nobody has visited yet can't be shown while TMDB is down.

**Choice**

| Route                   | Rendering                                                   | Revalidate                       |
| ----------------------- | ----------------------------------------------------------- | -------------------------------- |
| `/` (trending day)      | Static, prerendered at build, ISR                           | `export const revalidate = 3600` |
| `/week` (trending week) | Static, prerendered at build, ISR                           | `3600`                           |
| `/movie/[id]`           | On-demand ISR: nothing prebuilt, generated on first request | `21600` (6 h)                    |
| `/search?q=`            | Dynamic                                                     | `cache: "no-store"`              |

```ts
// app/movie/[id]/page.tsx
export const revalidate = 21600;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}
```

- Detail = one request, plus a second one for reviews only when there are more than 20 (TMDB returns them oldest-first). With ISR it runs at most once per regeneration (every 6 h while TMDB responds). _(my decision, D15)_
  _[revised during build · AI-drafted, candidate-approved]_
  Main: `GET /movie/{id}?append_to_response=videos,credits,watch/providers,reviews,recommendations&language=en-US&include_video_language=en`
  Reviews, only if `total_pages > 1`: `GET /movie/{id}/reviews?page={total_pages}` (plus the previous page, in parallel, when the last one has fewer than 3). If it fails, page 1 is used and `reviews_latest_failed` is logged.
- Static and ISR pages must not read `cookies()`, `headers()` or `searchParams`. Any of those makes the route dynamic.
- Check in the `next build` output that `/` and `/week` show as static (○).

**Alternatives dropped**

- **One route with `?window=week` / `?q=`:** reading `searchParams` makes the home dynamic and renders it on every request. Splitting routes by cache profile keeps the most-visited page as static HTML on the CDN.
- **PPR / Cache Components:** would allow one route with static and dynamic parts, but adds concepts to defend for the same result.
- **Prebuilding trending detail pages:** ties the build to TMDB for pages that go stale within hours. The first render costs one request and traffic concentrates on a few movies, so the cache fills itself.
- **Separate fetches with different TTLs:** doubles requests and cache entries for freshness no user would notice. I'd split only if some data needed minute-level freshness (`Promise.all`, one `revalidate` each).

**Known limitations**

- The rating on a home card (1 h) and on the detail page (6 h) can drift, e.g. 7.9 vs 7.8. These are two snapshots of the same data; matching TTLs wouldn't fix it because each page is cached when someone visits it. The detail page is the source of truth. Accepted.
- Adding languages or regions to the URL would multiply cache entries per movie. Not applicable today.

---

## 3. Data contract: validate at the boundary, map to domain types

**My rationale**

> TMDB responses are validated with zod at the boundary and mapped to domain types (posterUrl, year, rating: null when there are no votes), so components never see raw TMDB shapes. Invalid list items are dropped and logged, and invalid detail sub-blocks become empty; only a detail without id/title throws. pickTrailer keeps YouTube Trailers/Teasers only (else null), ranked by official, then type, then closeness to release (pre-release first), then key. Accepted limit: no reliable way to tell an original trailer from a later official re-upload.

**Choice:** `lib/tmdb/` split by what each module touches. The rule below is mine; the module table is _[revised during build · AI-drafted, candidate-approved]_.

**Rule:** Only modules that touch the token or env are server-only (`client.ts`, `index.ts`, `env.ts`); parsing, classification, mappers and image URLs are pure modules, testable in isolation and safe to import from the client.

| Module              | Contents                                                                                                                                                                  | Kind          | Imported by                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------- |
| `env.ts`            | zod check of `TMDB_READ_TOKEN` at module load                                                                                                                             | `server-only` | `client.ts`                           |
| `client.ts`         | fetch wrapper: Bearer token, timeout, structured error log                                                                                                                | `server-only` | `index.ts`                            |
| `index.ts`          | Public functions with validated input: `getTrending(window)`, `getMovie(id)`, `searchMovies(q)`, `toSearchQuery(raw)`                                                     | `server-only` | Pages                                 |
| `classify.ts`       | `classifyResponse`: 2xx / 404 / throw; `TmdbUpstreamError`                                                                                                                | Pure          | `client.ts`, parsers, `log.ts`, tests |
| `log.ts`            | Structured JSON logs (D6)                                                                                                                                                 | Pure          | `client.ts`, parsers                  |
| `schemas.ts`        | zod schemas for raw TMDB responses, only the fields used                                                                                                                  | Pure          | parsers                               |
| `trending.ts`       | Shared list parser (`parseMovieList`) for trending and search: per-item validation, drop + log, "none valid → throw"                                                      | Pure          | `index.ts`, tests                     |
| `movie.ts`          | `parseMovieBody`: root id/title required; videos, credits, genres, watch/providers degrade to empty (logged when invalid, all items fail, or an appended block is absent) | Pure          | `index.ts`, tests                     |
| `providers.ts`      | `parseUsProviders`: US only, five groups (D14)                                                                                                                            | Pure          | `movie.ts`, tests                     |
| `reviews.ts`        | `parseReviews`: 3 most recent, plain-text excerpts, avatars (D15)                                                                                                         | Pure          | `movie.ts`, tests                     |
| `latest-reviews.ts` | Which review pages to fetch and the merge; fetcher injected (D15)                                                                                                         | Pure          | `index.ts`, tests                     |
| `validate.ts`       | `validItems`: keep valid items, flag "all invalid"                                                                                                                        | Pure          | parsers                               |
| `mappers.ts`        | Shared field rules: dates, year, rating, list item → `MovieSummary`                                                                                                       | Pure          | parsers, tests                        |
| `trailer.ts`        | `pickTrailer` (rules below)                                                                                                                                               | Pure          | `movie.ts`, tests                     |
| `images.ts`         | TMDB image URLs and width → rendition mapping                                                                                                                             | Pure          | parsers, `TmdbImage` (client)         |
| `types.ts`          | Domain types                                                                                                                                                              | Pure (types)  | everywhere                            |

Components only know domain types. They never see `poster_path`; the image base URL lives in `images.ts`, used only by the parsers and the `TmdbImage` loader.

| Raw TMDB                           | Domain                                                | Rule                                                                |
| ---------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------- |
| `poster_path: string \| null`      | `posterUrl: string \| null`                           | `null` → placeholder                                                |
| `release_date: "" \| "1999-10-15"` | `releaseDate: string \| null`, `year: number \| null` | `""` → `null`                                                       |
| `runtime: 0 \| null \| 139`        | `runtimeMinutes: number \| null`                      | `0`/`null` → `null` (hidden)                                        |
| `vote_average`, `vote_count`       | `rating: { average, count } \| null`                  | `vote_count === 0` → `null`; UI shows "No ratings yet", never "0.0" |
| `overview: ""`                     | —                                                     | UI shows "No overview available."                                   |
| `original_title ≠ title`           | —                                                     | Shown as a subtitle                                                 |

Input schemas (procedure-shaped):

```ts
const TrendingWindow = z.enum(["day", "week"]);
// Revised during build (AI-drafted, candidate-approved): 1–100 code points after trim; lowercased only for TMDB.
// No 2-char minimum: it didn't stop scripts and blocked real titles (乱, "Ran").
// The real protection is rate limiting (Next steps).
const SearchQuery = z
  .string()
  .trim()
  .min(1)
  .refine((s) => Array.from(s).length <= 100)
  .transform((s) => s.toLowerCase());
// Regex on the raw param first, then conversion to number (DECISIONS.md D7)
const MOVIE_ID_PATTERN = /^[1-9]\d{0,7}$/;
const MovieId = z.string().regex(MOVIE_ID_PATTERN).transform(Number);
```

**Partial failures**

- **Lists:** parse as `unknown[]` and run `safeParse` per item. Invalid items are dropped with a `console.warn` that includes the id.
- **Detail:** the root schema requires only `id` and `title`; if that fails, throw. Each sub-block (`videos`, `credits`, `watch/providers`, `reviews`) is parsed separately and becomes empty on failure.

**`pickTrailer(videos, releaseDate): Trailer | null`**, with `Trailer = { youtubeKey, name, type }` (`type` drives the "Watch teaser" label):

1. Filter: `site === "YouTube"`, a URL-safe `key` (`/^[A-Za-z0-9_-]+$/`), and `Object.hasOwn(TYPE_RANK, v.type)` (`Trailer`/`Teaser` only). Nothing left → `null`, and the section isn't rendered.
2. Rank by `official` (true first).
3. Then by type: Trailer before Teaser.
4. Then by date relative to release: videos published on or before release come first (closest to release wins), then videos published after (oldest wins). If `releaseDate` is `null`, every video counts as before and the newest wins. An invalid `published_at` goes last.
5. Tie-break: `key` in alphabetical order (deterministic).

- Language is not a criterion, because `include_video_language=en` already filters it. `size` isn't either, because it doesn't break ties in practice.
- UI: the button reads "Watch teaser" when a Teaser is picked.

**Alternatives dropped**

- **Casting with `as`:** free, but it lies precisely in TMDB's traps (`""`, `null`, `0`).
- **Type before official:** let an unofficial "Trailer" from a third-party channel beat an official studio Teaser. Uploaders set the type; `official` is the more reliable signal.

**Known limitations**

- Can't tell an original trailer from a later official re-upload.
- Release date is compared at day granularity (midnight UTC). A same-day trailer can count as "after". Intentionally ignored: `release_date` has no timezone and is already approximate.

---

## 4. Errors and states

**My rationale**

> Responses are classified before caching: 200 and 404 are cached, while 5xx/429/network errors throw so ISR keeps serving the last good page. Trending with items but none valid means TMDB changed its contract, so it throws instead of caching an empty grid. A truly empty list shows an empty state. Broken image URLs fall back to the same placeholder as a `null` path. The home is prerendered at build, so if TMDB is down the build fails and the previous deploy stays live.

**Choice**

| TMDB response                                | `lib/tmdb` does                                             | Result                                                                                                        | Cached?                      |
| -------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| 200                                          | Returns data                                                | Normal page                                                                                                   | Yes                          |
| 404                                          | Page calls `notFound()`                                     | "Movie not found"                                                                                             | Yes                          |
| 5xx, 429, network                            | Throws                                                      | `error.tsx` ("We couldn't load this movie" + Try again → `retry()`, Next 16.3+ name for re-fetch + re-render) | No                           |
| Trending has items, none valid               | Throws (contract changed)                                   | ISR keeps the last good home                                                                                  | No                           |
| Trending is truly empty                      | Empty state ("No trending movies right now")                | —                                                                                                             | Yes                          |
| Secondary reviews request: 5xx, 429, timeout | Degrades to page-1 reviews and logs `tmdb_subblock_dropped` | Normal page, older reviews shown as the latest                                                                | Yes (up to 6 h)              |
| Search (`/search`): 5xx, 429, network        | Catches the classified error                                | Inline "Search is unavailable right now." + "Try again" link to the same URL; form and typed text intact      | No (`/search` is `no-store`) |

The last two rows (secondary reviews request, search) are _[revised during build · AI-drafted, candidate-approved]_.

- **A 5xx must never be returned as data,** or ISR would cache a broken page.
- **Exception: `/search` doesn't throw on TMDB failures** _[revised during build · AI-drafted, candidate-approved]_. The throw rule exists so ISR never caches a failure; `/search` is dynamic and `no-store`, so there is nothing to cache, and showing the error inline keeps the form and what the user typed. `app/search/error.tsx` only handles unexpected errors.
- Invalid ids (not matching `/^[1-9]\d{0,7}$/`) return `notFound()` without calling TMDB. Each distinct path under `/movie/` still creates a small 404 entry in the ISR cache, the same as valid-format ids that don't exist. Accepted limitation; the fix for both is IP rate limiting in middleware (Next steps), which can also reject invalid formats there. (DECISIONS.md D7)
- **No `loading.tsx` on `/movie/[id]`** _[revised during build · AI-drafted, candidate-approved]_. With ISR almost every visit is already-generated HTML, and `<Link>` prefetch covers navigation from the home. The skeleton only helped the first uncached render, and in exchange it made the content depend on JS: with a `loading.tsx` the page is wrapped in `<Suspense>`, the cached HTML ships the skeleton visible and the real content in a hidden block that an inline script swaps in. Trade-off accepted: the first visit to an uncached movie waits for TMDB with no skeleton.
- Broken image URLs → same placeholder as a `null` path (`onError` in `TmdbImage`).

**Alternatives dropped**

- **Caching an empty grid when every item fails validation:** it would hide a contract change behind "nothing trending" for an hour.

**Known limitations**

- The build depends on TMDB being up (for `/` and `/week`). Accepted: a failed build means the previous deploy stays live, not a broken site.
- A movie nobody has visited can't be shown while TMDB is down.
- Each distinct path under `/movie/` (invalid ids and valid-format ids that don't exist) creates a small 404 entry in the ISR cache. Fix: IP rate limiting in middleware (Next steps), which can also reject invalid formats (D7).
- If the secondary reviews request fails, the page can show older reviews as the latest until the next regeneration (≤ 6 h). Accepted: it's a secondary block and nothing breaks.

---

## 5. Language and region

**My rationale**

> UI and TMDB data are en-US; empty overviews fall back to "No overview available." Watch providers for every region come in the cached ISR response (trimmed, normalized if over ~10 KB gzipped). Region is read after hydration from a saved choice or the browser locale's region, falling back to US when absent, with a manual selector, so pages stay static. Accepted limit: non-US visitors briefly see US providers.

_(This describes the full design. Only the US-only part is shipped; the rest is the **Next step** below.)_

**Choice**

- UI in English, TMDB data in `en-US` (best TMDB coverage, US audience and reviewer).
- **Shipped:** "Where to watch" for **US only**. The page passes only `results.US`, with JustWatch attribution.

**Next step: region selector (designed, not shipped)**

- `watch/providers` returns **every** region (`results.US`, `results.AR`, …) in the response that's already cached, so choosing a region needs no extra request and no `headers()`.
- Server renders US. After hydration, in a `useEffect` (avoids a hydration mismatch), use `localStorage` if set, else `new Intl.Locale(navigator.language).region`, else US. Don't infer a country from a bare language like `"es"`.
- Manual selector "Showing providers for: United States ▾", saved to `localStorage` (try/catch). No data → "Not available to stream in {country}".
- Payload: measure with Fight Club (`Buffer.byteLength` of the trimmed object + RSC transfer size in DevTools). Under ~10 KB gzipped → send as is. Over → normalize: a provider dictionary by `provider_id`, plus arrays of ids per region.

**Alternatives dropped**

- **Spanish UI / `es-AR` data:** noise for a US reviewer, and patchy TMDB coverage (empty overviews, untranslated titles).
- **Region in the URL (`/movie/550/ar`):** multiplies cache entries per region for something the client can resolve with data it already has.

**Known limitations**

- (With the selector) non-US visitors briefly see US providers.

---

## 6. Stack

**My rationale**

> Tailwind only: the shipped scope has no component that justifies shadcn (it comes in with the region selector). Images use `next/image` through a client `TmdbImage` component whose loader maps widths to TMDB's pre-sized CDN images (`w185`–`original`). That keeps lazy loading, `srcset` and no layout shift, without spending Vercel's optimization quota. The YouTube thumbnail uses `unoptimized`.

**Choice:** Tailwind only, no shadcn. `next/image` through a client `TmdbImage` component with a per-component loader.

**Implementation notes**

- `TmdbImage` is `"use client"` and wraps `<Image loader={tmdbLoader}>` plus the `onError` placeholder. Use it for posters, backdrops and cast photos. A function `loader` can't be passed from a Server Component.
- Don't use a global `images.loaderFile`: it would route the YouTube thumbnail through the TMDB loader.
- **Rendition rule** _[revised during build · AI-drafted, candidate-approved]_: per image kind, the smallest documented TMDB rendition that is at least 90% of the requested width (posters `w92`–`w780`, backdrops `w300`–`w1280`, profiles `w45`/`w185`, provider logos `w92`). Above the largest: `original` for posters and profiles, the largest rendition for backdrops (the LCP image) and logos. Trade-off: slightly lighter images for at most ~11% upscaling (D15).
- Trailer: thumbnail `https://img.youtube.com/vi/{key}/hqdefault.jpg` with `<Image unoptimized>` and a play button. The iframe (`youtube-nocookie.com/embed/{key}`) loads only on click.

**Alternatives dropped**

- **shadcn/Radix:** adds `components/ui`, `cn()` and dependencies with nothing using them in the shipped scope.
- **Default Vercel image optimization + `remotePatterns`:** reprocesses images TMDB already serves pre-sized and spends quota.

---

## 7. Scope and build order

**Original rationale** _(superseded: reviews and search are now in scope, see the revised order below)_

> Built in deployable vertical slices: trending home → detail with trailer → pickTrailer tests → US watch providers → /week → polish. Search, region selector and rate limiting are designed here but deferred to Next steps; search is cut on purpose because it carries the most UI states and isn't in the brief.

**Revised after review** _(my words, translated)_

> With AI writing the code, generating it is fast. The time goes into reviewing it, iterating the design and verifying that what we designed works.

> Polish doesn't stay at the end. It's the part where AI contributes least (it drifts toward the generic card grid) and the part Ordinal looks at first, so that's where I invest my time. The grid and the detail are generated with the design thought through from the start, and design iteration comes right after the detail (block 3), before any extra feature.

_[revised during build · AI-drafted, candidate-approved]_ Block table built from my answers above.

| #   | Block                                                                                                    | Checkpoint                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 0   | Setup, CI (`tsc` + lint) and empty deploy to Vercel                                                      | Live link from the start; every later commit validated                                                                      |
| 1   | Home with trending                                                                                       | **CP1:** trending live                                                                                                      |
| 2   | Detail with trailer                                                                                      | **CP2:** explicit brief covered                                                                                             |
| 3   | Design iteration                                                                                         | "Nicely"                                                                                                                    |
| 4   | `pickTrailer` + `classifyResponse` tests, added to CI                                                    | Riskiest rules tested                                                                                                       |
| 5   | `/week`                                                                                                  | ○ with 1 h revalidate; `/week` → detail → "← Back" → `/week` verified (D13)                                                 |
| 6   | Where to watch (US)                                                                                      | US providers with visible JustWatch attribution; a movie with no US providers shows the empty message, not a broken section |
| 6b  | Reviews                                                                                                  |                                                                                                                             |
| 6c  | Search                                                                                                   |                                                                                                                             |
| 7   | Verification: static routes in the build, 5xx not cached, `/movie/0550` → 404, build fails without token | A step, not a commit: fixes go in separate `fix:` commits                                                                   |
| 8   | README and DESIGN.md                                                                                     |                                                                                                                             |

**6b Reviews:** add `reviews` to `append_to_response`; 2–3 truncated, "Read more" → review `url`, empty state, `author_details.rating` can be `null`.

**6c Search** at `/search?q=`: dynamic route, URL state, debounced `router.replace` inside `useTransition`, `no-store`, validated `q`. _[revised during build · AI-drafted, candidate-approved]_ _(no `<Suspense key={q}>`, results render in the Server Component so they work without JS; pending state from the transition; TMDB errors inline. D16.)_

**Next steps (README)** — out of scope by design _[revised during build · AI-drafted, candidate-approved]_:

- Region selector and provider payload normalization (§5).
- Per-IP rate limiting in middleware (§1); it can also reject invalid `/movie/` id formats before they reach ISR (D7).
- Search "Load more" (pages after the first; D16).
- Metrics (Vercel Analytics / Speed Insights).
- Full Content-Security-Policy (nonces for Next's inline scripts; YouTube, TMDB and Gravatar sources). Basic security headers ship now (D18).
- tRPC, once the client needs to read or mutate data (§1).
- Postgres, with user data (e.g. a watchlist synced across devices).

---

## 8. Production basics

**My rationale**

> CI runs `tsc --noEmit`, lint and tests on every push. _(Revised later, my words, translated:)_ tsc and lint from the first commit, so every following commit is validated; tests are added in block 4. The TMDB v4 read token is sent as a Bearer header (never in URLs) from `TMDB_READ_TOKEN`; `.env.example` documents it. A zod check at module load fails `next build`/`next dev` with a clear message if the token is missing.

**Checklist**

_[revised during build · AI-drafted, candidate-approved]_ Checklist items after the first draft (classifyResponse tests, README rows) and the ticks.

- [x] `lib/tmdb/env.ts`: zod check → `"Missing TMDB_READ_TOKEN — copy .env.example to .env.local"`
- [x] `.env.example` with an empty variable + comment on where to get it (TMDB → Settings → API); `.env.local` git-ignored
- [x] Token set in Vercel env vars
- [x] GitHub Action: `tsc --noEmit` and lint from block 0; tests added in block 4
- [x] `pickTrailer` tests: official Teaser beats unofficial Trailer; Trailer beats Teaser among official videos; pre-release closest wins; `releaseDate: null` → newest; no candidates → `null`
- [x] `classifyResponse` tests (pure function, no `server-only`, no token): 200 → data; 404 → not found; 500, 429 and network error → throws
- [x] Accessibility: `alt` on images, keyboard-navigable cards, visible focus
- [x] `next build` shows `/` and `/week` as static (○)
- [ ] README: setup, decisions summary, link to DESIGN.md and DECISIONS.md, real time spent, pinned Next.js version and why, next steps _(all done except the real time spent, filled in by the author)_
- [x] README production-basics table: Dockerfile n/a (Vercel builds from the repo); `/v1` API n/a (no public API of our own); readiness check replaced by the build (missing token or TMDB down → `next build` fails, previous deploy stays live); metrics → Next steps (Vercel Analytics / Speed Insights)
- [x] README line: "No database: all data is read-only from TMDB. Postgres would come in with user data (e.g. a watchlist synced across devices)."
- [ ] Add `francistogram` to the repo, send the live URL _(at delivery)_
