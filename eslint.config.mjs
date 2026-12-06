import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Images are plain <img> tags: the site is a static export with its own responsive images.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "dist/**",
    "_site/**",
    "_archive/**",
    "_to_delete/**",
    "nextjs/**",
    "assets/**",
    ".playwright-mcp/**",
    "next-env.d.ts",
    // Browser scripts carried over from the static site (animations, menu, cursor, deck).
    "src/scripts/**",
    "public/**",
  ]),
]);

export default eslintConfig;
