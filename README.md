# Movie Discovery

Trending movies from TMDB, built with Next.js (App Router), React, TypeScript and Tailwind.

> Work in progress. Full README (decisions summary, production basics, time spent, next steps) lands in the final docs step.
> Design: [DESIGN.md](./DESIGN.md) · Decision log: [DECISIONS.md](./DECISIONS.md)

## Setup

Requires Node 22 (see `.nvmrc`).

```bash
npm ci
cp .env.example .env.local   # then paste your TMDB API Read Access Token
npm run dev
```

## Scripts

| Script                            | What it does                                                  |
| --------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                     | Dev server                                                    |
| `npm run build`                   | Production build (fails without `TMDB_READ_TOKEN`, by design) |
| `npm run lint`                    | ESLint                                                        |
| `npm run typecheck`               | `tsc --noEmit`                                                |
| `npm run format` / `format:check` | Prettier                                                      |
