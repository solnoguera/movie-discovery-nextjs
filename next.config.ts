import type { NextConfig } from "next";

// Basic security headers for every route. A full Content-Security-Policy is a
// Next step: Next's inline scripts need nonces, plus YouTube, TMDB and
// Gravatar sources. frame-ancestors alone (no other directives) only stops
// the site from being embedded.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

// Cache Components stays OFF on purpose: DESIGN.md §2 relies on route segment
// `export const revalidate`, which Next 16 removes when cacheComponents is on.
// See DECISIONS.md D9.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
