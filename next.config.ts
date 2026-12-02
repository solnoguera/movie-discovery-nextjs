import type { NextConfig } from "next";

// Cache Components stays OFF on purpose: DESIGN.md §2 relies on route segment
// `export const revalidate`, which Next 16 removes when cacheComponents is on.
// See DECISIONS.md D9.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
