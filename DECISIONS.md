# DECISIONS.md

Decision log. Each entry has the decision, my rationale and an honest **origin**:

- **Candidate** — my design, written before or without AI input.
- **Candidate, prompted by AI** — the AI (Claude Code) raised a risk or question; the decision and reasoning are mine.
- **AI-proposed, candidate approved** — the AI suggested it; I reviewed and accepted it.

Rationale written in Spanish is translated literally and marked _(translated)_.

The base design lives in [DESIGN.md](./DESIGN.md): the original brief is **Candidate**; later revisions there are labeled. This file records decisions made after the brief was written.

---

## D1. Architecture, rendering, data contract, errors, stack (DESIGN.md §1–§6)

**Origin:** Candidate for the original brief. Everything in DESIGN.md marked "revised during build" is AI-drafted, candidate-approved; quotes marked _(translated)_ are the candidate's own words. See DESIGN.md for rationale, alternatives and limitations.

---

## D2. Build order (supersedes the order in DESIGN.md §7)

**Origin:** Candidate, prompted by AI (the AI flagged scope vs. the challenge's suggested 1–2 h).

**Rationale** _(translated)_

> With AI writing the code, generating it is fast. The time goes into reviewing it, iterating the design and verifying that what we designed works.

| Block | Content                                                                                                  |
| ----- | -------------------------------------------------------------------------------------------------------- |
| 0     | Setup, CI (`tsc` + lint) and empty deploy to Vercel                                                      |
| 1     | Home with trending                                                                                       |
| 2     | Detail with trailer                                                                                      |
| 3     | Design iteration                                                                                         |
| 4     | `pickTrailer` + `classifyResponse` tests (added to CI)                                                   |
| 5     | `/week`                                                                                                  |
| 6     | Where to watch (US)                                                                                      |
| 6b    | Reviews                                                                                                  |
| 6c    | Search                                                                                                   |
| 7     | Verification: static routes in the build, 5xx not cached, `/movie/0550` → 404, build fails without token |
| 8     | README and DESIGN.md                                                                                     |

- No time limits per block. Reviews and search are in scope, in that order, after block 6. What stays in Next steps (region selector, rate limiting, metrics, tRPC, Postgres) is there by scope.
- CI in block 0 _(translated)_: "tsc and lint from the first commit, so every following commit is validated. Tests are added in block 4."
- Verification (block 7) is a step, not a commit. Any fixes it finds go in separate `fix:` commits, so the history shows what verification caught.
- Block 6 is verified by: US providers shown with visible JustWatch attribution; a movie with no US providers shows the empty message, not a broken section.
- The README keeps a line with the real time spent.

---

## D3. Polish is not left for the end

**Origin:** Candidate, prompted by AI (the AI flagged that polish was the last block and the first thing Ordinal sees).

**Rationale** _(translated)_

> It's the part where AI contributes least (it drifts toward the generic card grid) and the part Ordinal looks at first, so that's where I invest my time. The grid and the detail are generated with the design thought through from the start, and design iteration comes right after the detail (block 3), before any extra feature.

---

## D4. No Postgres

**Origin:** Candidate, prompted by AI (the AI flagged that the JD lists Postgres).

**Rationale** _(translated)_

> With AI, database code comes out fast, but the cost isn't writing it: it's hosting, migrations and, for a watchlist to make sense, users. All of that adds surface to review and defend in a scope where all data is read-only and comes from TMDB.

**README line:** "No database: all data is read-only from TMDB. Postgres would come in with user data (e.g. a watchlist synced across devices)."

---

## D5. Production basics on Vercel

**Origin:** Candidate, prompted by AI (the AI noted that the default checklist assumes a backend service).

| Item            | Status                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Dockerfile      | Not applicable. Vercel builds from the repo.                                                                                   |
| `/v1` API       | Not applicable. There is no public API of our own.                                                                             |
| Readiness check | Replaced by the build. If the token is missing or TMDB doesn't respond, `next build` fails and the previous deploy stays live. |
| Metrics         | Next step (Vercel Analytics or Speed Insights).                                                                                |
| **Applies**     | Live deploy, CI, env validation, server-side token, errors never cached.                                                       |

---

## D6. Structured logging for TMDB errors

**Origin:** Candidate, prompted by AI (the AI asked about observability).

- In the fetch wrapper: `console.error(JSON.stringify({ event: "tmdb_error", status, path, route }))`. Uses the TMDB path, never the token.
- Dropped list items use the same format, with the item id.
- `route` is a label passed by the caller (e.g. `getMovie` → `"movie_detail"`). The wrapper can't read the Next route without `headers()`, which would make static routes dynamic. _(AI-proposed, candidate approved.)_

---

## D7. Canonical movie IDs: 404, no redirect

**Origin:** Candidate, prompted by AI (the AI flagged that `z.coerce` accepts `/movie/0550` and `/movie/550.0`, duplicating ISR entries).

- Validate the raw param with `/^[1-9]\d{0,7}$/` before parsing. Invalid ids return `notFound()` without calling TMDB. Each distinct path under `/movie/` still creates a small 404 entry in the ISR cache, the same as valid-format ids that don't exist. Accepted limitation; the fix for both is IP rate limiting in middleware (Next steps), which can also reject invalid formats there.
- _Corrected in block 2_ (Candidate, prompted by AI verification): the original text also promised "without creating a cache entry". Verified false with `next start`: `/movie/0550` and `/movie/abc` are cache HITs on a second visit, because ISR caches per path before the page code runs. No code added; documented instead.

**Rationale** _(translated)_

> No redirect, because every link is generated by the app itself, so nobody reaches /movie/0550 by navigating.

**Amendment: bounded IDs** (Candidate, prompted by AI: the AI flagged that every distinct well-formed ID creates a cached 404 entry)

> _(translated)_ I mitigate and document it. I limit the regex to 8 digits, which leaves ample margin over current TMDB IDs and cuts absurd IDs. What remains (someone walking valid IDs) is the same problem as search's open proxy, and the real fix is the same: per-IP rate limiting, already in Next steps. It goes as a known limitation next to that one.

---

## D8. `pickTrailer` in a pure module

**Origin:** AI-proposed, candidate approved.

- `pickTrailer` lives in a module with no `server-only` import and no env validation, so Vitest can import it. (`server-only` throws outside the React Server environment, and the env check runs at module load.)

---

## D9. Pinned Next.js version

**Origin:** AI-proposed, candidate approved.

- Pin a Next.js version where `export const revalidate` behaves as designed in DESIGN.md §2 (not under Cache Components). The README states which version and why.
- Decided by verification _(candidate)_: try 16.5 with Cache Components off; if `/` builds as static (○) with a 1 h revalidate, keep 16.5; otherwise use 15.5.29.
- **Result (block 0):** 16.5.0 kept. `next build` shows `○ /` with `Revalidate 1h`. Re-checked in block 1 once the page actually fetches from TMDB.

---

## D10. `classifyResponse` as a pure, tested function

**Origin:** Candidate, prompted by AI (the AI asked whether the 5xx invariant should be tested or only checked by hand).

**Rationale** _(translated)_

> It's the most important invariant in the design and shouldn't depend on checking it by hand.

- `classifyResponse` is a pure function with no `server-only` and no token. The `server-only` fetch wrapper only calls it.
- Tests: 200 → data; 404 → not found; 500, 429 and network error → throws.

---

## D11. Repo and deploy

**Origin:** Candidate.

- Private GitHub repo `movie-discovery` on the `solnoguera` account. Named after the product, not the company, so it can go public in a portfolio later.
- `francistogram` is invited at delivery, together with the email with the URL, so they see the finished version and not work in progress.
- Vercel: the candidate imports the repo from the Vercel dashboard once. Every push to `main` deploys, branches get previews, and no Vercel credentials are used in the AI session.
- `TMDB_READ_TOKEN` is set in the Vercel project's env vars before the first deploy; without it the build fails by design.
- The AI confirms with the candidate before creating the repo and before deploying.
- The TMDB token is set locally by the candidate in `.env.local`; it never goes through the chat.

---

## D12. Visual direction

**Origin:** Candidate.

_(translated)_

- **Theme:** dark, near-black (`#0b0b0c`), neutral greys and a single accent, amber, used for the rating and active states. Posters stand out on dark, and it's what a film site is expected to look like.
- **Hero for #1 of the day:** full-width backdrop with a gradient that fades into the background. On top: big title, year, rating, two lines of overview and a "View details" button. No trailer on the home, to avoid an extra request per movie.
- **Grid #2–#20, poster-first:** 2:3 posters with only title and year below. Rating as a small badge on the poster. Ranking number discreet in the corner in display type, because it's trending and the order matters.
- **Density:** 2 columns on mobile, 3–4 on tablet, 5–6 on desktop. Generous gaps, no card borders or shadows: the poster is the card.
- **Typography:** a display serif for titles (Instrument Serif or Fraunces via `next/font`) for an editorial feel away from the template look; Geist or Inter for UI and small text.
- **Interaction:** on hover the poster scales slightly (1.03) with a subtle ring; visible focus uses the same ring color and style. The Today / This week toggle is a segmented control in the header.
- **Ring width** _(amended after review; rationale AI-proposed, decision candidate's)_: 1px on hover, 2px on focus. With a keyboard, 1px is hard to see; on hover, 2px stops being subtle.
- **Detail page:** same line: backdrop on top with the same gradient, poster overlapping its bottom edge, title in the serif.
- **Spirit:** Letterboxd's poster-first approach with magazine typography.

**Implementation notes** _(AI, within this direction)_

- Instrument Serif picked over Fraunces (first named; single 400 weight suits a display face). Swappable in one line.
- A short top gradient on each poster keeps the rank and rating legible on light posters.
- The Today / This week toggle (block 5) is two `<Link>`s with `aria-current="page"` on the active one (amber, the accent for active states); it works without JS and is shown only on `/` and `/week` (on the detail, "← Back" covers navigation).

---

## D13. Design iteration (block 3)

**Origin:** Candidate (after reviewing the detail page with sparse TMDB data, e.g. `/movie/1466042`).

_(translated)_

- **Empty backdrop:** if there's no backdrop but there is a poster, use the poster blurred and enlarged as the hero background. If there's neither, shrink the block so the title doesn't sit under 56vh of black.
- **Cast without a photo:** a placeholder with the actor's initials on a `bg-surface` circle, instead of an empty slot.
- **Back button on the detail:** "← Back" top left (visible text). Always goes to the last list seen, a trending tab (`/`, `/week`) or a search (`/search?q=…` with the query as typed), or `/` if none: a plain `<Link>` whose `href` is `/` on the server and the remembered list on the client (`lastListPath`, module state in `lib/navigation.ts`, recorded by `/`, `/week` and `/search`; a full reload resets it). Its `aria-label` depends on the destination: "Back to trending" or "Back to search results" _(extended in block 6c)_. It never leaves the site and works without JS. **Trade-off:** it doesn't restore the scroll position (the browser's Back button does), and a full reload on the detail resets `lastListPath`, so after `/week` → detail → reload, Back goes to `/` (expected for module state; verified in block 5). The detail doesn't read `searchParams`, so it stays static.
  - _How we got here (AI flagged both problems; decisions are the candidate's):_ the first version used `document.referrer` to decide on `router.back()`, but the referrer doesn't change on client-side navigation. The second used an in-app navigation flag + `router.back()`; the reviewer found, and it was reproduced, that direct entry → logo → browser Back → "← Back" left the site. Both mechanisms were dropped for a plain link.
- **Trailer without JS:** the play control is an `<a href="https://www.youtube.com/watch?v={key}">`; with JS a plain click is intercepted to play inline (youtube-nocookie iframe) and focus moves to the iframe. Modified clicks keep the link.
- **Verified in block 5:** `/week` → detail → "← Back" → `/week`.

---

## D14. Where to watch (block 6)

**Origin:** Candidate.

_(translated)_

- Only `results.US` reaches the page, trimmed to name, logo and `display_priority`. Verified: none of the 52 providers that only exist in other regions appear in the HTML or its inline RSC payload for Fight Club (81 KB of all-region data on the server, 1.5 KB for US).
- Five groups with English labels, in this order: **Stream** (`flatrate`), **Free** (`free`), **Free with ads** (`ads`), **Rent**, **Buy**. Options with no extra payment first. Each ordered by `display_priority`; empty groups aren't rendered.
  - _Amended after the first version (Candidate, prompted by AI: Fight Club is free with ads on Pluto TV, and an ads-only movie would have shown "Not available to stream in the US.")_ _(translated)_: a false empty message is worse than a longer section.
- Logos via `TmdbImage` at `w92`, with the provider name as `alt`.
- `results.US.link` (TMDB's options page) as "See all options"; "Powered by JustWatch" visible in the section.
- "Not available to stream in the US." only when all five groups are empty (verified with _The Man with the Bag_).

**Implementation notes** _(AI, within this spec)_: the mapper is pure (`lib/tmdb/providers.ts`) and tested; a non-https `link` is dropped so it can never become a `javascript:` href; duplicate provider names within a group are deduped. A changed contract (non-array group, all items invalid, missing appended block) is logged as `tmdb_subblock_dropped` instead of silently becoming "not available" (reviewer finding).

---

## D15. Reviews (block 6b)

**Origin:** Candidate.

_(translated)_

- Content as plain text, no markdown library: basic syntax (`**`, `_`, `[x](url)`, multiple line breaks) is stripped and the rest is rendered as text. React escapes it, so there's no injection risk and no extra dependency.
- Excerpt of ~300 characters, cut on a word boundary, with "…". "Read more" goes to the review's URL on TMDB, validated as https like the providers link.
- The 3 most recent by `created_at` (TMDB returns them oldest first).
  - _Amended (Candidate, prompted by the reviewer: with > 20 reviews, page 1 only held the oldest ones; Endgame showed 2019 reviews as "most recent")_ _(translated)_: a second request only when needed. If `total_pages > 1`, fetch the last page; if it holds fewer than 3 reviews (`total_results - 20 * (total_pages - 1)`), also the previous one, in parallel, unless it's page 1 (already here). If the secondary request fails, don't throw: log `tmdb_subblock_dropped` with `reason: "reviews_latest_failed"` and show the 3 most recent from page 1. The main content can't go down because of reviews. Verified: Endgame now shows Oct 12, 2026 · Jan 14, 2026 · Feb 26, 2024. A failed secondary request is cached with the page for up to 6 h (page-1 reviews shown as the latest): accepted by the candidate as a secondary-block limitation (DESIGN §4).
- Avatar: an `avatar_path` like `"/https://secure.gravatar.com/…"` drops the leading slash and is used as an external URL; otherwise it goes through `TmdbImage`; no avatar → initials, as in the cast.
- `author_details.rating` can be null: then it isn't shown, never "0".
- Dates in en-US ("Oct 15, 2024").
- Empty: "No reviews yet." More than 3: "See all {total} reviews on TMDB".

**Implementation notes** _(AI, within this spec)_: `stripMarkdown`, `truncateAtWord`, `formatDate` and `safeHttpsUrl` live in a pure `lib/text.ts` (the providers link now uses the same `safeHttpsUrl`); dates are formatted in UTC so server rendering is deterministic; external avatars are limited to Gravatar hosts and loaded with `referrerPolicy="no-referrer"` (anything else falls back to initials, since an arbitrary host would be a tracking pixel on every visit); only the first ~2,000 characters of a review are processed for the excerpt; a missing `reviews` block logs `tmdb_subblock_dropped` (reason `absent`) like the other appended blocks. The image loader now accepts a rendition up to 10% narrower than requested, so a 40px avatar (next/image asks for 48) gets `w45` (5 KB) instead of `w185` (56 KB).

**Image loader trade-off** _(rule kept global by the candidate: it applies the same to every image kind)_: slightly lighter images in exchange for minimal upscaling, at most ~11% (1/0.9), e.g. `w45` shown at 48px is ~7%.

---

## D16. Search (block 6c)

**Origin:** Candidate. Architecture from DESIGN.md §1/§7 (dynamic `/search?q=`, URL state, debounced `router.replace` in `useTransition`, `<Suspense key={q}>` (removed, see below), `no-store`, validated `q`).

_(translated)_

- Input only on `/search`, with autofocus. In the header, a magnifier link to `/search`: "Search" on desktop, icon only on mobile, `aria-label="Search"`.
- Same poster grid, without ranking. First TMDB page only, with "Showing 20 of {total} results" when there are more. "Load more" → Next steps.
- States: an empty `q` makes no request and shows "Search for a movie by title."; no results: "No movies found for “{q}”."; the result count is announced with `aria-live="polite"`.
- Without JS: `<form method="get" action="/search">` with `<input type="search" name="q">`. With JS: 300 ms debounce, `router.replace` inside `useTransition`. The URL keeps what the user typed; trim + lowercase only when calling TMDB.
- Back from a result returns to the same search (D13).
- `robots: noindex` on `/search`, so result pages aren't indexed.
- _Revised after review (Candidate, prompted by AI: `<Suspense key={q}>` hid the results without JS, and `error.tsx` replaced the form on a mid-typing failure)_ _(translated)_:
  - No `<Suspense key={q}>`: results render directly in the Server Component, so they arrive visible in the HTML without JS. With JS, the transition's `isPending` dims the previous results and shows "Searching…" next to the input.
  - TMDB errors on search are shown inline, not through `error.tsx`: the page catches the classified error and shows "Search is unavailable right now." in place of the results, with the form and the typed text intact, plus a "Try again" link to the same URL (works without JS). Safe because `/search` is `no-store`: the throw rule exists so ISR doesn't cache failures, and here there is no cache. `app/search/error.tsx` stays for unexpected errors only.
  - `SearchQuery`: minimum 1 character after trim, maximum 100 counted in code points. The 2-character minimum didn't stop anyone (a script sends 2 characters just as easily) and blocked real titles like 乱. The real protection is rate limiting, still in Next steps.
  - Verified: no-JS search shows visible results; a simulated 429 keeps the input text and shows the inline message (no `error.tsx`); typing again brings results; `/search?q=乱` finds _Ran_.

**Implementation notes** _(AI, within this spec)_: the fallback `error.tsx` calls `retry()`, not `reset()`: in Next 16.3+ `reset()` re-renders without re-fetching. A single `useTransition` is shared by the form and the results area through a small client provider, so results stay server HTML. The live region is persistent and results write into it, because a region mounted together with its text is often not announced. Trending and search share one list parser (same §4 rules: drop + log invalid items, none valid → throw). The input follows external URL changes (header link, browser back/forward) without overwriting what the user is typing. Verified in Chrome: search → detail → "← Back" returns to the same search with its results. To fit logo, tabs and the search icon at 320 px, tabs and logo are slightly smaller below 360 px (measured: no overflow at 320/360/390/768).

---

## D17. Recommendations ("More like this")

**Origin:** Candidate, prompted by the simulated hiring panel (no discovery feature beyond trending).

_(translated)_ Add recommended movies: `recommendations` in `append_to_response`, the same poster grid, hidden when empty. Nothing else the panel suggested goes in.

**Implementation notes** _(AI, within this spec)_: same validation and mapping as the trending grid; the movie itself and duplicates are dropped; capped at 12 (two rows of 6 on desktop); a broken or all-invalid block degrades to empty and is logged like any sub-block.

---

## D18. Pre-delivery changes after the reviews

**Origin:** Candidate, after the full-diff review, the simulated hiring panel and the production-readiness audit (all run by the AI).

_(translated)_

- Time spent: reported separately, when the brief was covered and what was added after by choice (the author fills in the numbers).
- Labels: "Candidate" only for the original brief; the rest of DESIGN.md is marked "revised during build (AI-drafted, candidate-approved)". `AGENTS.md` (Next.js agent boilerplate) removed; `.claude/agents/reviewer.md` kept with a neutral description and mentioned in the README as part of the workflow. Commit history untouched.
- README: one page, no internal labels, the not-applicable checklist rows in one line; the key decisions are written by the author.
- `prefetch={false}` only on search results: measured, each search prefetched (and rendered, calling TMDB for) the visible results' detail pages; now 0.
- Security headers, `next build` in CI (with the token as a repository secret) and Dependabot. Speed Insights stays in Next steps.
