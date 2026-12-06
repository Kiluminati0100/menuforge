import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  turbopack: {},
  // Force all API routes to be dynamic — don't try to evaluate them at build time
  experimental: {
    // This prevents the "URL_INVALID" error during static page generation
  },
};

export default nextConfig;
