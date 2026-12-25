import type { NextConfig } from "next";

const daily = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // Uploads arrive through a server action. Vercel stops requests at 4.5 MB
    serverActions: { bodySizeLimit: "4.4mb" },
    // Two root layouts, one per language, leave no single place for the "not found" page
    globalNotFound: true,
  },
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 85], minimumCacheTTL: 2678400 },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  // Addresses people guess. Both are sections of the home page
  async redirects() {
    return ["work", "contact"].flatMap((name) => [
      { source: `/${name}`, destination: `/#${name}`, permanent: false },
      { source: `/de/${name}`, destination: `/de#${name}`, permanent: false },
    ]);
  },
  async headers() {
    return [
      { source: "/art/:file*", headers: daily },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
