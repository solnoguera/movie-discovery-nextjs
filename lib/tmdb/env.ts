import "server-only";
import { z } from "zod";

// Validated at module load: a missing token fails `next build` / `next dev`
// with a clear message instead of a confusing 401 from TMDB later.
const EnvSchema = z.object({
  TMDB_READ_TOKEN: z.string().trim().min(1),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error("Missing TMDB_READ_TOKEN — copy .env.example to .env.local");
}

export const env = parsed.data;
