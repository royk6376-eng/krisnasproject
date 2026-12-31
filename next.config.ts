import type { NextConfig } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://krisnasproject.omnexlab.site").replace(/\/$/, "");

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // GitHub Pages is static hosting. Pages files are emitted to out/.
  // Assets are addressed from the canonical custom domain so the same build
  // also works from https://royk6376-eng.github.io/krisnasproject/.
  assetPrefix: process.env.NODE_ENV === "production" ? SITE_URL : undefined,
  env: {
    NEXT_PUBLIC_SITE_URL: SITE_URL,
  },
};

export default nextConfig;
