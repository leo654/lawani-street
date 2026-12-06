# Lawani St — Next.js

The Lawani St site built with Next.js 16 and React 19. It keeps the markup, styles, animations, page
transitions and URLs from the former static HTML site. The old Vite source is preserved in the sibling
`html-legacy-backup-2026-12-06` directory and is not part of this application.

## Run it

Needs Node.js 22.23.5 or newer in the 22.x line, 24.22.3 or newer in the 24.x line, or 26.13.1+. The project pins Node 24.22.3 in `.nvmrc`; install it with `nvm install` and `nvm use`.

Double-click `Open Website.command`, or:

```bash
npm install
npm run dev          # http://localhost:4300 (set PORT to use another)
```

The launcher picks the first free port from 4300, so it never collides with other projects.

| Command | What it does |
| --- | --- |
| `npm run dev` | Local development with live reload, on port 4300 |
| `npm run build` | Static site in `out/`, served from the root of a domain |
| `npm run build:pages` | Static site in `out/` for GitHub Pages (`/lawani-street`) |
| `npm run preview` | Serves `out/` locally after a build |
| `npm run lint` | ESLint for maintained app source |
| `npm run typecheck` | TypeScript check without emitting files |

## Editing content

Everything on the site is edited in the content editor (Payload) at **http://localhost:4300/admin**
while the site runs on your Mac. The first visit asks you to create your login.

- **Projects:** each case study, its row on the home page and its line in the work index. Drag projects
  to reorder them; the order sets the case numbers and which project comes next.
- **Home page, Contact page, Privacy page:** their words, pictures and videos.
- **Settings:** header notes, email and social links, footer words, the 404 page and every page's search
  and sharing details.
- **Media:** every picture and video. Upload web-ready files; they are used exactly as uploaded.

Changes save as you type and show on your local site straight away (the side-by-side preview refreshes
too). Press **Publish** when a change is ready: only published content goes into the live site.

The editor works on `content/editor.db` (it also holds your login, so it stays on this computer) and
uploads go to `public/media/`.

**Publish site** (top right in the editor) sends your published content to the live site: it copies
the content, without logins or editor settings, into `content/payload.db`, commits that file and the
uploads, and pushes them to GitHub, which rebuilds the site in a few minutes. It needs this folder to
be a copy of the site's GitHub repository, set up once in GitHub Desktop; it uses the GitHub sign-in
GitHub Desktop already has. Only those content files are committed.

`npm run seed` rebuilds the content from the original site (`content/seed/`) into `content/editor.db`
— it replaces everything, so only use it to start over.

## Where things are

```
src/
  app/
    (site)/            Home, /work, /contact, /privacy and every case study (/[slug]) share this root layout
    (deck)/pitchdeck/  The résumé deck (its own layout: dark theme)
    (redirects)/       /me and /team forward to the About section
    global-not-found.tsx  404 page
  components/
    site/              Header, menu, footers, the <html> shell (SiteDocument), fonts, runtime
    home/              Home page sections
    work/              Home project list (ProjectArchive) and the work index (WorkIndex)
    case-study/        Case study layout: hero, story, pictures, next project
  content/             Page copy: case study stories and pictures, contact, privacy, 404, résumé deck
  cms/                 The editor's content types: collections (projects, media, users) and globals
  payload.config.ts    The editor's configuration (database, uploads)
  lib/content.ts       Reads published content for the pages
  cms/publish/         The editor's "Publish site" button (snapshot, commit, push)
  styles/              The site's CSS. entries/ has one stylesheet per page type.
  motion/              Motion as React: smooth scroll (Lenis), the page curtain and in-app page
                       changes, the motion kit (GSAP), cursor, résumé overlay, per-page features
  three/               3D (React Three Fiber, WebGPU with WebGL 2 fallback): the shared canvas,
                       the footer field, and a 3D cup kept for comparison (add ?cup=3d to the address)
  scripts/             The coffee cup: line art drawn on a 2D canvas (components/cup-3d.js), with a
                       lid rebuilt from a reference drawing
public/
  assets/              Images, video, fonts and the web manifest (served as-is)
tools/post-export.mjs  Tidies the static export (see below)
```

## Adding a project

In the editor, open **Projects → Create new**: fill in the overview (title, tags, mark, home page
pictures), the story, the pictures (rows of one or two pictures, videos or embedded animations) and
search & sharing, then **Publish**. Its page, its row on the home page, its line in the work index, the
"next project" cards and the sitemap all follow automatically.

## How it works

- **Static export.** `npm run build` (with `NEXT_PHASE_EXPORT=1`) builds plain HTML files, so it can be hosted anywhere static,
  including GitHub Pages. Pages are server components; motion and 3D are client components.
- **In-app page changes.** Links stay plain `<a>` tags. A click closes the page curtain, takes the page's
  motion down under it, has the Next.js router swap the page (no full load) and lifts the curtain off the
  new one (`src/motion/PageTransition.tsx`). Back and forward close the curtain at once and return to
  where you were. The résumé page, and anything the router cannot swap, still loads in full.
- **Relative links.** Links and image paths are relative (`work`, `assets/…`), as before, so the same build
  works at any base path. The 404 page sets `<base>` so it works at any address.
- **One stylesheet per page.** Each page imports one file from `src/styles/entries/`; `postcss-import`
  inlines its `@import`s in order (`postcss.config.mjs`), so the cascade is exactly what the CSS was
  written for. Edit the files in `src/styles/` as usual; changes show up live. Each entry starts with a
  marker (`entries/marks/`): after an in-app page change, `PageStylesheet` switches on only the new
  page's stylesheet, so pages seen earlier cannot mix their rules in.
- **Page identity.** Each page marks its `<main>` with `data-page` (for example
  `case-study case-study--vatug`) and puts the same classes on `<body>` with `BodyClass`, where the
  stylesheets look for them.
- **Fonts.** The `@font-face` rules live in `components/site/FontFaces.tsx` so their URLs carry the base
  path and match the font preload.
- **Tidy export.** `tools/post-export.mjs` keeps each page's navigation data (`work.txt`, which the
  router fetches) and removes the per-segment prefetch files Next.js writes in a folder beside each
  page: the site never prefetches through the router, and on GitHub Pages a `work/` folder beside
  `work.html` would stop `/work` from loading.

## Going live

The active workflow is `.github/workflows/pages.yml`. It checks lint and types, builds with
`npm run build:pages` on every push to `main`, and publishes `out/` to GitHub Pages. The CMS Publish
button works from a Git checkout with an upstream configured; it commits only `content/payload.db`
and `public/media/`.
