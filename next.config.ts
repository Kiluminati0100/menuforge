import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  turbopack: {},
  // Override any plugin-injected webpack config to prevent the Turbopack error
  webpack: undefined,
};

export default nextConfig;
