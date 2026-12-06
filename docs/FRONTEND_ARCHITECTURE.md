# Frontend architecture

The repository root is the active Next.js 16 application. The App Router builds the public portfolio and the Payload editor during local development; production publishing is a static export for GitHub Pages.

## Route ownership

| Route group | Purpose | Main layout |
| --- | --- | --- |
| `src/app/(site)/` | Home, work, project, contact, privacy and cup-study pages | `src/app/(site)/layout.tsx` |
| `src/app/(deck)/` | Résumé and presentation deck | `src/app/(deck)/layout.tsx` |
| `src/app/(payload)/` | Local Payload admin and API routes | `src/app/(payload)/layout.payload.tsx` |
| `src/app/(redirects)/` | Legacy `/me` and `/team` redirects | `src/app/(redirects)/layout.tsx` |

Route-group names organize files and do not appear in public URLs. Dynamic project pages come from published CMS content through `generateStaticParams`.

## UI and styles

- `src/components/site/` owns the shared shell, header, navigation, fonts and page stylesheet switcher.
- `src/components/home/`, `work/` and `case-study/` own page-family UI.
- `src/motion/` owns page transitions, Lenis and feature-specific GSAP motion.
- `src/three/` owns the shared WebGL scenes and cup study.
- `src/styles/design-tokens*.css` owns global design values. `src/styles/entries/` is the per-route-family import manifest; keep its order stable because it defines the cascade.
- `lamalama-ui-site.css` is the shared portfolio baseline; `lamalama-ui.css` is the presentation baseline. Treat both as compatibility layers. Put new feature rules in focused files (for example `case-study-*.css`, `work-*.css`, `index-*.css`, and the button/menu systems) and import them once from the relevant route entry.
- `PageStylesheet` switches off previously loaded route styles after in-app navigation. Keep the marker at the beginning of each entry stylesheet.

When extracting old rules from either baseline, preserve source order and verify the affected routes at desktop and mobile widths. Avoid appending one-off feature overrides to the end of a global baseline.

## Content flow

Payload runs locally at `/admin`. It edits `content/editor.db` and saves uploaded media to `public/media/`. The Publish button creates the public-only snapshot `content/payload.db`, then commits that snapshot and uploads. It requires this folder to be a Git checkout with an upstream configured.

Static builds read the snapshot, not the local editor database. The editor database, sessions and preferences stay local and are ignored by Git.

## Build and deploy

- `npm run dev` runs the full Next.js server and Payload editor on port 4300.
- `npm run build` creates a static export in `out/`.
- `npm run build:pages` sets `/lawani-street` as the GitHub Pages base path and runs `tools/post-export.mjs` on the export.
- `.github/workflows/pages.yml` checks lint and TypeScript, builds the site on pushes to `main`, and deploys `out/`.
- `.gitattributes` sends binary images, fonts and video through Git LFS. GitHub Actions checks LFS files out before building.

Node must satisfy Payload's supported engine range: Node 22.23.5 or newer in the 22.x line, 24.22.3 or newer in the 24.x line, or 26.13.1+. `.nvmrc` pins 24.22.3.

The former Vite/static-site source and generated exports are preserved in the sibling `html-legacy-backup-2026-12-06` directory; they are not part of this app or its deploy.
