// Shared item validation for sub-blocks (DESIGN.md §4). Pure.
import type { z } from "zod";

/**
 * Keeps the valid items. Calls onAllInvalid when items exist but none is
 * valid: that's a contract change, and degrading to empty silently would hide
 * it behind a page cached for hours. Empty input → [] without a call.
 */
export function validItems<T>(
  items: readonly unknown[],
  schema: z.ZodType<T>,
  onAllInvalid: () => void,
): T[] {
  const valid = items.flatMap((x) => {
    const r = schema.safeParse(x);
    return r.success ? [r.data] : [];
  });
  if (items.length > 0 && valid.length === 0) onAllInvalid();
  return valid;
}
