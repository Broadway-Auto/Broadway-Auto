import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "5216",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "5216",
        pathname: "/uploads/**",
      },
    ],
  },
  async rewrites() {
    const backendOrigin = process.env.BACKEND_ORIGIN ?? "http://127.0.0.1:5216";
    return [
      // Crawlers (e.g. Google) request /favicon.ico; serve brand SVG so search results pick up the right icon after re-crawl.
      { source: "/favicon.ico", destination: "/ba-ligature-v2.svg" },
      { source: "/api/v1/:path*", destination: `${backendOrigin}/api/v1/:path*` },
      { source: "/uploads/:path*", destination: `${backendOrigin}/uploads/:path*` },
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
