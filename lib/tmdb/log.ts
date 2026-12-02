// Structured logs (DECISIONS.md D6). One JSON object per line so Vercel logs
// can be filtered by `event`. Never log the token or full request headers.

type LogFields = Record<string, string | number | null>;

export function logError(event: string, fields: LogFields): void {
  console.error(JSON.stringify({ event, ...fields }));
}

export function logWarn(event: string, fields: LogFields): void {
  console.warn(JSON.stringify({ event, ...fields }));
}
