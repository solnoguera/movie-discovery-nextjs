// server-only fetch wrapper: builds the request, sends the token as a Bearer
// header (never in the URL), and delegates the cache-safety decision to the
// pure classifyResponse (DECISIONS.md D10).
import "server-only";
import { env } from "./env";
import { classifyResponse, isTimeout, TmdbUpstreamError } from "./classify";
import { logTmdbError } from "./log";

const API_BASE = "https://api.themoviedb.org/3";
const TIMEOUT_MS = 8000;

export type TmdbResult = { found: true; body: unknown } | { found: false };

type TmdbRequest = {
  path: string;
  params?: Record<string, string>;
  /** Caller-provided label for logs: the wrapper can't read the Next route
   *  without headers(), which would make static routes dynamic (D6). */
  route: string;
  init?: Pick<RequestInit, "cache">;
  /** Logged with errors (e.g. which reviews page failed). */
  page?: number;
  /** Defaults to 8 s; best-effort secondary calls pass a shorter one. */
  timeoutMs?: number;
};

export async function tmdbFetch({
  path,
  params = {},
  route,
  init,
  timeoutMs = TIMEOUT_MS,
  page,
}: TmdbRequest): Promise<TmdbResult> {
  const url = `${API_BASE}${path}?${new URLSearchParams(params)}`;

  try {
    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        headers: {
          Authorization: `Bearer ${env.TMDB_READ_TOKEN}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (cause) {
      classifyResponse({ kind: "network_error", cause }); // always throws
      throw cause; // unreachable; keeps TS control flow honest
    }

    if (
      classifyResponse({ kind: "response", status: response.status }) ===
      "not_found"
    ) {
      return { found: false };
    }

    try {
      return { found: true, body: await response.json() };
    } catch (cause) {
      // A 200 with an unreadable body is an upstream failure, not data. The
      // timeout signal also covers the body read, so tell the two apart.
      throw isTimeout(cause)
        ? new TmdbUpstreamError(
            response.status,
            "timeout",
            "TMDB body read timed out",
            { cause },
          )
        : new TmdbUpstreamError(
            response.status,
            "invalid_json",
            "TMDB returned invalid JSON",
            { cause },
          );
    }
  } catch (error) {
    logTmdbError(error, { path, route, page });
    throw error;
  }
}
