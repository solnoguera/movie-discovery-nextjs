// Pure response classification (DECISIONS.md D10). No `server-only`, no token,
// so it can be unit-tested. The invariant it guards: an upstream failure is
// never returned as data, so ISR never caches a broken page.

export type FetchOutcome =
  | { kind: "response"; status: number }
  | { kind: "network_error"; cause: unknown };

export type Classification = "ok" | "not_found";

/** Machine-readable cause, logged as `reason` (D6). */
export type UpstreamReason =
  | "timeout"
  | "network_error"
  | "http_error"
  | "invalid_json"
  | "endpoint_not_found"
  | "unexpected_shape"
  | "no_valid_items";

export class TmdbUpstreamError extends Error {
  readonly status: number | null;
  readonly reason: UpstreamReason;

  constructor(
    status: number | null,
    reason: UpstreamReason,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "TmdbUpstreamError";
    this.status = status;
    this.reason = reason;
  }
}

export function isTimeout(cause: unknown): boolean {
  return cause instanceof Error && cause.name === "TimeoutError";
}

/**
 * 2xx → "ok" (cacheable data); 404 → "not_found" (cacheable 404 page).
 * Anything else (5xx, 429, 401, other 4xx, network error) throws, so the
 * render fails and ISR keeps serving the last good version.
 */
export function classifyResponse(outcome: FetchOutcome): Classification {
  if (outcome.kind === "network_error") {
    const timeout = isTimeout(outcome.cause);
    throw new TmdbUpstreamError(
      null,
      timeout ? "timeout" : "network_error",
      timeout ? "TMDB request timed out" : "TMDB network error",
      { cause: outcome.cause },
    );
  }
  const { status } = outcome;
  if (status >= 200 && status < 300) return "ok";
  if (status === 404) return "not_found";
  throw new TmdbUpstreamError(
    status,
    "http_error",
    `TMDB responded with ${status}`,
  );
}
