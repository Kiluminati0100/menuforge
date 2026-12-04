import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: undefined,
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  turbopack: {},
};

export default nextConfig;
