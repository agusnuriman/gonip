import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // E2E dan preview dev mengakses server lewat 127.0.0.1, bukan localhost.
  // Tanpa ini, Next memblokir resource dev lintas-origin sehingga hidrasi klien gagal.
  allowedDevOrigins: ["127.0.0.1"],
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
