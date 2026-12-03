import path from "node:path";
import { fileURLToPath } from "node:url";
import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

// Two modes:
//  - `npm run dev`: a normal Next.js server with the content editor (Payload) at /admin.
//  - `npm run build` / `build:pages`: a static export of the site only. The editor's routes are
//    named *.payload.tsx / *.payload.ts and only count as routes outside the export.
const isExport = process.env.NEXT_PHASE_EXPORT === "1";

// GitHub Pages serves the site from /lawani-street, so that build sets NEXT_PUBLIC_BASE_PATH
// (see the build:pages script). Local development runs at the root.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: isExport ? "export" : undefined,
  pageExtensions: isExport ? ["tsx", "ts"] : ["tsx", "ts", "payload.tsx", "payload.ts"],
  basePath,
  images: { unoptimized: true },
  // This folder sits inside the old site's folder, which has its own package-lock.json;
  // pin the project root here so Next.js doesn't watch the whole parent folder.
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
    // React Three Fiber and drei import "three"; the site renders with three's WebGPU build (which
    // falls back to WebGL 2 by itself). Pointing "three" there keeps one copy of three.js in the
    // bundle instead of two.
    resolveAlias: { three: "./src/three/three-alias.ts" },
  },
  experimental: {
    // The site and the editor have separate root layouts, so the 404 page is global.
    globalNotFound: true,
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
