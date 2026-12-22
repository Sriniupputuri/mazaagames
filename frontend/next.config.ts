import type { NextConfig } from "next";

const trim = (u: string) => u.replace(/\/+$/, "");
const DEVELOPER_URL = trim(process.env.NEXT_PUBLIC_DEVELOPER_URL || "http://localhost:3001");
const ADMIN_URL = trim(process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3002");

const nextConfig: NextConfig = {
  // Shared code lives in ../shared as TypeScript source, so Next.js compiles it with this app
  transpilePackages: ["@mazaa/shared"],

  // The old all-games page was removed: the home page lists every game now
  // (old links like /games?category=Racing keep their genre).
  async redirects() {
    return [
      { source: "/games", destination: "/", permanent: false },
      // The developer portal and admin panel are separate apps now; send old links there
      { source: "/developer", destination: `${DEVELOPER_URL}/`, permanent: false },
      { source: "/developer/:path*", destination: `${DEVELOPER_URL}/:path*`, permanent: false },
      { source: "/admin", destination: `${ADMIN_URL}/`, permanent: false },
      { source: "/admin/:path*", destination: `${ADMIN_URL}/:path*`, permanent: false },
    ];
  },
};

export default nextConfig;
