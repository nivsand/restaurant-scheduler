import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer", "puppeteer-core"],
  // Chromium's compressed binary is read at runtime, so file tracing misses it
  // and the PDF route fails on Vercel unless it is included explicitly.
  outputFileTracingIncludes: {
    "/api/schedule/**": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
};

export default nextConfig;
