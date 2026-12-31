import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import { join } from "node:path";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://krisnasproject.omnexlab.site").replace(/\/$/, "");
// Decided at build time so the static HTML never renders a broken portrait
// while waiting for hydration: placeholder SVG until the real PNG is added.
const HAS_OWNER_PORTRAIT = existsSync(join(process.cwd(), "public", "images", "owner-portrait.png"));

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
    NEXT_PUBLIC_HAS_OWNER_PORTRAIT: HAS_OWNER_PORTRAIT ? "1" : "0",
  },
};

export default nextConfig;
