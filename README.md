# Movie Discovery

**Live:** https://movie-discovery-eight-omega.vercel.app

A movie discovery site on the TMDB API: what's trending today and this week, with a detail page for every movie.

![Home: #1 trending today as a hero, then a poster grid](docs/screenshots/home.jpg)
![Detail: backdrop, poster, rating, trailer](docs/screenshots/detail.jpg)

## Features

- Trending today (`/`) and this week (`/week`), #1 as a hero, #2–#20 as a poster grid
- Movie detail: overview, runtime, genres, rating, director, trailer (plays inline, links to YouTube without JS), top cast
- Reviews: the 3 most recent, as plain-text excerpts
- Where to watch in the US: Stream, Free, Free with ads, Rent, Buy (data by JustWatch)
- Search (`/search`), with URL state, works without JS
- Empty, error and sparse-data states throughout; keyboard and screen-reader friendly

## Quick start

**Prerequisites:** Node 22 (`.nvmrc`; `engines` ≥ 22.12) and a free [TMDB account](https://www.themoviedb.org/signup) for an API Read Access Token. The repository is private for now: cloning needs access.

```bash
git clone https://github.com/solnoguera/movie-discovery.git
cd movie-discovery
cp .env.example .env.local   # paste your TMDB "API Read Access Token" (themoviedb.org → Settings → API)
npm install
npm run dev                  # http://localhost:3000
npm test                     # unit tests (Vitest)
npm run build && npm start   # production build, locally
```

With `TMDB_READ_TOKEN` missing or empty, `npm run build` fails on purpose with `Missing TMDB_READ_TOKEN — copy .env.example to .env.local`.

**Next.js 16.5** with Cache Components **off**: the caching design relies on route-segment `export const revalidate`, which Next 16 removes when Cache Components is on.

Other scripts: `npm run lint`, `npm run typecheck`, `npm run format:check`. `npm install` may print a peer-dependency warning from `eslint-config-next` about ESLint 10; it's harmless (lint passes).

## Key decisions

- **Server Components, no API of our own:** pages call TMDB from a `server-only` module; the token never reaches the browser.
- **ISR and static routes:** `/` and `/week` are static (ISR 1 h); movie pages are generated on first visit (ISR 6 h); search is dynamic and never cached.
- **Classify before caching:** a TMDB 5xx/429/network error is never returned as data, so ISR keeps serving the last good page.
- **Validate at the boundary, degrade per block:** zod parses TMDB responses into domain types; a broken trailer, cast, reviews or providers block shows as empty (and is logged) instead of breaking the page.
- **Where to watch, US only:** region selection is designed to happen on the client from data already cached (Next step), so pages stay static.
- **Every request has a reason:** one request per movie (plus one or two for the latest reviews only when there are more than 20, since TMDB returns them oldest-first); images use TMDB's pre-sized renditions instead of Vercel's optimizer.

Full reasoning, alternatives and limitations: [DESIGN.md](./DESIGN.md).

## Production checklist

| Item                | Status                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| Live deploy         | ✅ Vercel, auto-deploy on push to `main`, previews per branch                                             |
| CI                  | ✅ GitHub Actions: lint, typecheck, format check, tests                                                   |
| Env validation      | ✅ zod at module load; the build fails with a clear message without the token                             |
| Secrets server-side | ✅ Bearer token only in `server-only` modules, never in URLs or logs                                      |
| Errors never cached | ✅ classified responses; tested                                                                           |
| Structured logs     | ✅ JSON events (`tmdb_error`, `tmdb_item_dropped`, `tmdb_subblock_dropped`)                               |
| Dockerfile          | Not applicable: Vercel builds from the repo                                                               |
| `/v1` API           | Not applicable: there's no public API of our own                                                          |
| Readiness check     | Replaced by the build: missing token or TMDB down → `next build` fails and the previous deploy stays live |
| Metrics             | Next step (Vercel Analytics / Speed Insights)                                                             |

## No database

All data is read-only from TMDB. Postgres would come in with user data (e.g. a watchlist synced across devices).

## Known limitations

- The build depends on TMDB being up (a failed build keeps the previous deploy live).
- A movie nobody has visited yet can't be shown while TMDB is down.
- No per-IP rate limiting: search goes through our server to TMDB.
- Every distinct path under `/movie/` creates a small 404 entry in the ISR cache.
- If the secondary reviews request fails, older reviews can show as the latest until the next regeneration (≤ 6 h).
- Home and detail ratings can differ slightly (two cache snapshots of the same data).
- No way to tell an original trailer from a later official re-upload.
- The first visit to an uncached movie waits for TMDB with no skeleton.
- "← Back" doesn't restore the scroll position (the browser's Back button does).
- Where to watch is US only.

## Next steps

- Region selector for Where to watch, with provider payload normalization
- Per-IP rate limiting in middleware (also rejecting invalid `/movie/` ids before ISR)
- Metrics (Vercel Analytics / Speed Insights)
- Search "Load more"
- tRPC, once the client needs to read or mutate data
- Postgres with user data (e.g. a watchlist)

## How this was built

Built with AI assistance (Claude Code). I wrote the design brief first ([DESIGN.md](./DESIGN.md)); the AI implemented, reviewed each commit with a reviewer subagent and raised risks; every design decision, its rationale and its origin (mine, mine prompted by the AI, or AI-proposed and approved) is in [DECISIONS.md](./DECISIONS.md).

**Time spent:** _TBD, filled in by the author._
