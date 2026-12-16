import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  async headers() {
    return [{
      source: "/((?!api/|_next/).*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'" },
      ],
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
