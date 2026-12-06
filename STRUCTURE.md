# Codebase structure

The repository root is the single active Next.js application. The former Vite/static-site copy is kept outside this project as a local backup and is not part of the build or deploy.

```text
html/
├── .github/workflows/pages.yml   # GitHub Pages build and deploy
├── content/
│   ├── editor.db                 # local editor database; ignored by Git
│   ├── payload.db                # published content snapshot
│   └── seed/                     # starter content and media
├── public/
│   ├── assets/                   # fonts, images, videos and favicons
│   └── media/                    # CMS uploads
├── src/
│   ├── app/                      # route groups: site, deck, redirects, Payload
│   ├── cms/                      # collections, globals and content publishing
│   ├── components/               # site, home, work and case-study UI
│   ├── content/                  # story and page content
│   ├── lib/                      # content and metadata access
│   ├── motion/                   # page transitions and motion features
│   ├── styles/entries/           # route-family CSS composition
│   ├── three/                    # shared WebGL/3D scenes
│   └── scripts/                  # browser-side legacy interactions
├── tools/                        # static export finishing and content tools
├── next.config.ts                # dev server and static-export modes
└── package.json                  # Next, Payload and verification commands
```

`npm run dev` runs the site and local Payload editor. `npm run build` exports to `out/`; `npm run build:pages` adds the `/lawani-street` base path for GitHub Pages. The Pages workflow deploys `out/` from `main`.

For route ownership, CSS layering, content flow and deployment details, see [docs/FRONTEND_ARCHITECTURE.md](docs/FRONTEND_ARCHITECTURE.md).
