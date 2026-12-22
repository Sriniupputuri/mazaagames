import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Shared code lives in ../shared as TypeScript source, so Next.js compiles it with this app
  transpilePackages: ["@mazaa/shared"],
};

export default nextConfig;
