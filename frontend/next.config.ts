import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./lib/imageHosts";

const trim = (u: string) => u.replace(/\/+$/, "");
const DEVELOPER_URL = trim(process.env.NEXT_PUBLIC_DEVELOPER_URL || "http://localhost:3001");
const ADMIN_URL = trim(process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3002");

const nextConfig: NextConfig = {
  // Shared code lives in ../shared as TypeScript source, so Next.js compiles it with this app
  transpilePackages: ["@mazaa/shared"],

  // Game pictures are resized and converted to WebP on first request, then kept for a month
  images: {
    remotePatterns: IMAGE_HOSTS.map((hostname) => ({ protocol: "https" as const, hostname, port: "" })),
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },

  // The developer portal and admin panel are separate apps now; send old links there
  async redirects() {
    return [
      // The games list is the home page now; keep old links working (their ?category=… is passed on)
      { source: "/games", destination: "/", permanent: false },
      { source: "/developer", destination: `${DEVELOPER_URL}/`, permanent: false },
      { source: "/developer/:path*", destination: `${DEVELOPER_URL}/:path*`, permanent: false },
      { source: "/admin", destination: `${ADMIN_URL}/`, permanent: false },
      { source: "/admin/:path*", destination: `${ADMIN_URL}/:path*`, permanent: false },
    ];
  },
};

export default nextConfig;
