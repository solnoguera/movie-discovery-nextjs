# Movie Discovery

**Live:** https://movie-discovery-eight-omega.vercel.app — what's trending on TMDB today and this week, with a detail page for every movie.

![Home](docs/screenshots/home.jpg)
![Detail](docs/screenshots/detail.jpg)

**Features:** trending today and this week · movie detail with trailer, cast and reviews · where to watch in the US · more like this · search (works without JS).

## Quick start

Needs Node 22 and a free [TMDB account](https://www.themoviedb.org/signup) (Settings → API → API Read Access Token). The repo is private for now.

```bash
git clone https://github.com/solnoguera/movie-discovery.git && cd movie-discovery
cp .env.example .env.local   # paste the token
npm install
npm run dev                  # http://localhost:3000
npm test
```

With the token missing or empty, `npm run build` fails on purpose with a clear message. Next.js 16.5, with Cache Components off because the caching relies on route-level `revalidate`, which it removes.

## Key decisions

1. **No API layer of its own.** Server Components call TMDB from a server-only module; the token is a Bearer header read from an env var and never reaches the client. tRPC or route handlers would add a layer with no client fetching data to justify it. Cost: every search goes through the Next server.
2. **Static wherever possible.** Home and `/week` are ISR (1 h), movie pages are generated on demand (ISR, 6 h), and only search is dynamic. Interactive state lives in the URL or the client, so it never makes a page dynamic. Cost: a rating can differ slightly between the card and the detail page.
3. **Errors are never cached.** 200 and 404 are cached; 5xx, 429 and timeouts throw, so ISR keeps serving the last good page, and a failed build keeps the previous deploy live. Search is the one exception: it isn't cached, so errors show inline and the form stays usable. Cost: a movie nobody has visited yet can't load while TMDB is down.
4. **Validate at the boundary, degrade per unit.** TMDB responses go through zod and are mapped to honest types (null, never "" or 0). A broken list item is dropped, a broken section renders empty, and only a missing id or title fails the page; every drop is logged. Cost: a section can be empty for reasons only the logs show.
5. **Picking the trailer.** Official first, then Trailer over Teaser, then the video closest to release (pre-release first), with a deterministic tiebreak; no Trailer or Teaser means no button. Cost: TMDB data can't tell an original trailer from a later official re-upload, so Fight Club shows its throwback trailer.

Details, alternatives and limitations: [DESIGN.md](./DESIGN.md). Decision log with each decision's origin: [DECISIONS.md](./DECISIONS.md).

## Production checklist

|          |                                                                  |
| -------- | ---------------------------------------------------------------- |
| Deploy   | Vercel, on every push to `main`                                  |
| CI       | Lint, typecheck, format, tests and production build              |
| Config   | Token validated at startup; build fails without it               |
| Secrets  | Token only on the server, never in URLs or logs                  |
| Errors   | A TMDB failure is never cached; pages keep the last good version |
| Logs     | Structured JSON events for TMDB failures and dropped data        |
| Security | Basic security headers; Dependabot                               |

Not applicable on Vercel with no API or database of our own: Dockerfile, versioned API, readiness endpoint (the build plays that role).

**No database:** all data is read-only from TMDB. Postgres would come in with user data (e.g. a watchlist synced across devices).

## Known limitations

- No per-IP rate limiting: search goes through our server to TMDB.
- The build depends on TMDB; a movie nobody has visited yet can't be shown while TMDB is down.
- Every distinct `/movie/…` path creates a small cached 404.
- A failed request for the latest reviews can show older ones for up to 6 h.
- The first visit to an uncached movie waits for TMDB with no skeleton.
- Where to watch is US only.

## Next steps

Region selector for where to watch · per-IP rate limiting · Speed Insights · full Content-Security-Policy · search "Load more" · Postgres with user data.

## How this was built

I wrote the design brief first ([DESIGN.md](./DESIGN.md)) and built it with Claude Code. My workflow: the AI implemented each step, a reviewer subagent ([`.claude/agents/reviewer.md`](./.claude/agents/reviewer.md)) reviewed each commit before push, and I reviewed and decided. Every decision, with its origin, is in [DECISIONS.md](./DECISIONS.md).
