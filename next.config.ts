import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["exceljs", "@react-pdf/renderer"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(process.env.CODESPACES === "true"
    ? {
        experimental: {
          serverActions: {
            allowedOrigins: ["localhost:3000", "*.app.github.dev"],
          },
        },
      }
    : {}),
};

export default nextConfig;