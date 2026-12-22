import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  experimental: {
    // CSS modules are grouped by the routes that use them. The default merged messages, filters and ad editor styles
    // into chunks the home page also loads (PageSpeed: 60 KB unused, render-blocking CSS)
    cssChunking: "graph",
  },
  async headers() {
    return [{
      source: "/((?!api/|_next/).*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'" },
      ],
    }, {
      // public/img: Next sends max-age=0 and Cloudflare turned it into 4 hours. 30 days in the browser: a changed
      // picture gets a new file name (like catalog-photos/*-v3), otherwise visitors may keep the old one that long.
      source: "/img/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=604800" }],
    }];
  },
  // Ad pages moved from /product to /ad: old links (search engines, notifications, payment returns) keep working
  async redirects() {
    return [
      { source: "/product/:path*", destination: "/ad/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
