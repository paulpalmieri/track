import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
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
