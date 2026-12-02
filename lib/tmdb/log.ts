// Structured logs (DECISIONS.md D6). One JSON object per line so Vercel logs
// can be filtered by `event`. Never log the token or request headers.
import { TmdbUpstreamError } from "./classify";

type LogFields = Record<string, string | number | null>;
export type LogContext = { path: string; route: string; page?: number };

export function logError(event: string, fields: LogFields): void {
  console.error(JSON.stringify({ event, ...fields }));
}

export function logWarn(event: string, fields: LogFields): void {
  console.warn(JSON.stringify({ event, ...fields }));
}

/** Logs every TMDB failure as one `tmdb_error` event, then lets it propagate. */
export function logTmdbError(
  error: unknown,
  { path, route, page }: LogContext,
): void {
  const upstream = error instanceof TmdbUpstreamError ? error : null;
  logError("tmdb_error", {
    status: upstream?.status ?? null,
    reason: upstream?.reason ?? "unknown",
    path,
    route,
    ...(page !== undefined && { page }),
  });
}
