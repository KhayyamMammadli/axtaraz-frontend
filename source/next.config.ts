import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  // Ad pages moved from /product to /ad: old links (search engines, notifications, payment returns) keep working
  async redirects() {
    return [
      { source: "/product/:path*", destination: "/ad/:path*", permanent: true },    ];
  },
};

export default nextConfig;
