import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  experimental: {
    // Keep visited and prefetched pages for 5 minutes so going back or switching tabs is instant.
    // Pages with <RefreshIfStale> then refresh themselves in the background; our own writes
    // (Server Actions) invalidate this cache anyway.
    staleTimes: { dynamic: 300, static: 300 },
  },
  async redirects() {
    // Old routes from before the mobile redesign.
    return [
      { source: "/weight", destination: "/stats/weight", permanent: false },
      { source: "/body", destination: "/stats/weight", permanent: false },
      { source: "/mood", destination: "/stats/mood", permanent: false },
      { source: "/habits", destination: "/stats", permanent: false },
      { source: "/habits/:kind", destination: "/stats/:kind", permanent: false },
    ];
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
