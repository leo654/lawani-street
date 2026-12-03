// Runs after `next build` (static export). Tidies `out/` for GitHub Pages.
//
// Pages link to each other in-app: the router fetches each page's data from `<page>.txt` (and
// `index.txt` for the home page), so those stay. What goes:
//  - the per-segment prefetch files (`__next.*.txt`, and the folders of them Next writes beside each
//    page). The site never prefetches through the router, and a folder named like a page
//    (out/work/ beside out/work.html) makes GitHub Pages redirect /work to /work/, which 404s;
//  - the copies of the 404 page under `_not-found` (GitHub Pages serves 404.html).
import { existsSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("../", import.meta.url).pathname;
const OUT = join(ROOT, "out");
const output = process.env.LAWANI_OUTPUT_DIR || "out";
let removed = 0;
const remove = (path) => {
  rmSync(path, { recursive: true });
  removed++;
};

for (const name of readdirSync(OUT)) {
  const path = join(OUT, name);
  if (name.startsWith("__next.") || name.startsWith("_not-found")) {
    remove(path);
    continue;
  }
  if (!statSync(path).isDirectory()) continue;
  const prefetchOnly = readdirSync(path).every((file) => file.startsWith("__next."));
  if (prefetchOnly && existsSync(`${path}.html`)) remove(path);
}

// Pages only: files copied from public/ (standalone animations) are not routes.
const PUBLIC = new URL("../public/", import.meta.url).pathname;
const missing = readdirSync(OUT)
  .filter((name) => name.endsWith(".html") && name !== "404.html" && !existsSync(join(PUBLIC, name)))
  .filter((name) => !existsSync(join(OUT, name.replace(/\.html$/, ".txt"))));
if (missing.length) console.warn(`post-export: no navigation data for ${missing.join(", ")} (those pages load in full)`);
console.log(`post-export: removed ${removed} prefetch files and folders`);
if (output !== "out") {
  const destination = join(ROOT, output);
  rmSync(destination, { recursive: true, force: true });
  renameSync(OUT, destination);
  console.log(`post-export: moved site to ${output}/`);
}
