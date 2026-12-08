/**
 * Loads the site's current content into the content editor (Payload): every project, its pictures
 * and videos, and the site settings. Run with `npm run seed`. It starts from an empty database each
 * time, so only run it to rebuild the content from content/seed/*.json.
 */
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
import { convertHTMLToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { getPayload } from "payload";
import config from "../src/payload.config";

type Item = {
  kind: "image" | "video" | "embed" | "component";
  media?: string;
  poster?: string | null;
  alt?: string;
  loading?: string;
  fetchPriority?: string | null;
  figureClass?: string | null;
  embedUrl?: string;
  embedTitle?: string;
  component?: string;
  width?: number;
  height?: number;
  preload?: string;
};
type SeedProject = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  fields: string[];
  disciplines: string[];
  mark: string;
  panel: string;
  listGallery: { image: string; alt: string; plain: boolean }[];
  story: { heading: string; text: string }[];
  opening: Item;
  gallery: ({ blockType: "feature"; item: Item; rowClass: string | null } | { blockType: "pair"; shape: string; left: Item; right: Item })[];
  seo: { title: string; description: string; socialDescription: string | null; image: string | null; imageAlt: string | null };
};

const root = process.cwd();
const pages: Record<string, { title: string; description: string; socialDescription?: string; image?: string; imageAlt?: string; themeColor: string }> =
  JSON.parse(fs.readFileSync(path.join(root, "content/seed/page-seo.json"), "utf8"));
const projects: SeedProject[] = JSON.parse(fs.readFileSync(path.join(root, "content/seed/projects.json"), "utf8"));

const payload = await getPayload({ config });
const resolvedConfig = await config;
const richTextEditorConfig = await editorConfigFactory.default({ config: resolvedConfig });
const escapeHTML = (value: string) => value.replace(/[&<>"']/g, (character) => entities[character]);
const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const textToHTML = (value: string) =>
  value
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${escapeHTML(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");

// Start from an empty database and media folder.
for (const collection of ["projects", "media"] as const) {
  await payload.delete({ collection, where: { id: { exists: true } }, overrideAccess: true });
}
fs.rmSync(path.join(root, "public/media"), { recursive: true, force: true });

// The first description used for each file becomes the picture's own description.
const firstAlt = new Map<string, string>();
const noteAlt = (file: string | null | undefined, alt: string | undefined) => {
  if (file && alt && !firstAlt.has(file)) firstAlt.set(file, alt);
};
for (const p of projects) {
  p.listGallery.forEach((g) => noteAlt(g.image, g.alt));
  noteAlt(p.opening.media, p.opening.alt);
  for (const row of p.gallery) {
    for (const it of row.blockType === "pair" ? [row.left, row.right] : [row.item]) noteAlt(it.media, it.alt);
  }
}

const uploaded = new Map<string, number>();
async function media(file: string | null | undefined, alt?: string | null): Promise<number | undefined> {
  if (!file) return undefined;
  const existing = uploaded.get(file);
  if (existing) return existing;
  const doc = await payload.create({
    collection: "media",
    data: { alt: alt ?? firstAlt.get(file) ?? "" },
    filePath: file.startsWith("content/") ? path.join(root, file) : path.join(root, "public", file),
    overrideAccess: true,
  });
  uploaded.set(file, doc.id as number);
  return doc.id as number;
}

async function item(it: Item) {
  const ownAlt = it.media ? firstAlt.get(it.media) : undefined;
  return {
    kind: it.kind,
    media: await media(it.media),
    poster: await media(it.poster),
    alt: it.kind === "image" && it.alt !== ownAlt ? it.alt : undefined,
    loading: it.loading as "lazy" | "eager" | undefined,
    fetchPriority: (it.fetchPriority ?? undefined) as "high" | "low" | undefined,
    figureClass: it.figureClass ?? undefined,
    embedUrl: it.embedUrl,
    embedTitle: it.embedTitle,
    component: it.component as "tyol-logo" | undefined,
    width: it.width,
    height: it.height,
    preload: it.preload as "none" | "metadata" | undefined,
  };
}

for (const p of projects) {
  await payload.create({
    collection: "projects",
    overrideAccess: true,
    draft: false,
    data: {
      _status: "published",
      title: p.title,
      slug: p.slug,
      date: `${p.date}-15T12:00:00.000Z`,
      summary: p.summary,
      fields: p.fields,
      disciplines: p.disciplines,
      mark: (await media(p.mark))!,
      panel: (await media(p.panel))!,
      listGallery: await Promise.all(
        p.listGallery.map(async (g) => ({
          image: (await media(g.image))!,
          alt: g.alt !== firstAlt.get(g.image) ? g.alt : undefined,
          plain: g.plain,
        })),
      ),
      story: p.story.map((section) => ({
        ...section,
        formattedText: convertHTMLToLexical({ editorConfig: richTextEditorConfig, html: textToHTML(section.text), JSDOM }),
      })),
      opening: await item(p.opening),
      gallery: await Promise.all(
        p.gallery.map(async (row) =>
          row.blockType === "pair"
            ? { blockType: "pair" as const, shape: row.shape as "normal" | "square" | "landscape", left: await item(row.left), right: await item(row.right) }
            : { blockType: "feature" as const, item: await item(row.item), rowClass: row.rowClass ?? undefined },
        ),
      ),
      seo: {
        title: p.seo.title,
        description: p.seo.description,
        socialDescription: p.seo.socialDescription ?? undefined,
        image: await media(p.seo.image, p.seo.imageAlt),
        imageAlt: p.seo.imageAlt ?? undefined,
      },
    },
  });
  payload.logger.info(`Seeded ${p.title}`);
}

const pageSeo = async (key: string) => {
  const page = pages[key];
  return {
    title: page.title,
    description: page.description,
    socialDescription: page.socialDescription,
    image: await media(page.image ?? "assets/img/og-home.jpg", page.imageAlt),
    imageAlt: page.imageAlt,
    themeColor: page.themeColor,
  };
};

const pagesSeed = JSON.parse(fs.readFileSync(path.join(root, "content/seed/pages.json"), "utf8"));

await payload.updateGlobal({
  slug: "settings",
  overrideAccess: true,
  data: {
    ...pagesSeed.settings,
    headerNotes: {
      home: "Ambition, made real",
      work: "Cases with teeth",
      caseStudies: "Cases with teeth",
      contact: "Start something worth building",
      privacy: "Privacy & cookies",
      notFound: "Page not found",
    },
    bookingUrl: "https://calendly.com/leonardlawani/30min",
    seo: {
      home: await pageSeo("home"),
      work: await pageSeo("work"),
      contact: await pageSeo("contact"),
      privacy: await pageSeo("privacy"),
      notFound: await pageSeo("notFound"),
      resume: await pageSeo("pitchdeck"),
    },
  },
});

// Home page sections.
type V = { file: string; poster: string | null; width: number | null; height: number | null; label?: string | null };
const home = JSON.parse(fs.readFileSync(path.join(root, "content/seed/home.json"), "utf8"));
const vid = async (v: V) => ({ file: (await media(v.file, v.label ?? ""))!, poster: await media(v.poster), width: v.width, height: v.height, label: v.label ?? undefined });
await payload.updateGlobal({
  slug: "home",
  overrideAccess: true,
  draft: false,
  data: {
    _status: "published",
    hero: {
      ...home.hero,
      video: (await media(home.hero.video))!,
      poster: await media(home.hero.poster),
      showreel: (await media(home.hero.showreel))!,
    },
    services: home.services,
    workIndex: home.workIndex,
    clients: {
      logos: await Promise.all(
        home.clients.logos.map(async (l: { image: string; name: string; width: number; height: number }) => ({ ...l, image: (await media(l.image, l.name))! })),
      ),
    },
    about: {
      ...home.about,
      photo: { image: (await media(home.about.photo.image, home.about.photo.alt))!, width: home.about.photo.width, height: home.about.photo.height },
      avatar: await vid(home.about.avatar),
      swatch: await vid(home.about.swatch),
      portrait: await vid(home.about.portrait),
    },
  },
});

// Résumé deck.
const resume = JSON.parse(fs.readFileSync(path.join(root, "content/seed/resume.json"), "utf8"));
type Chapter = { label: string; thumb: string; width: number; height: number };
const chapter = async (c: Chapter) => ({ ...c, thumb: (await media(c.thumb))! });
noteAlt(resume.cv.portrait, resume.cv.portraitAlt);
resume.services.items.forEach((s: { image: string; imageAlt: string }) => noteAlt(s.image, s.imageAlt));
resume.vibe.tiles.forEach((t: { media: string; alt?: string }) => noteAlt(t.media, t.alt));
resume.thoughts.cards.forEach((c: { image: string; alt: string }) => noteAlt(c.image, c.alt));
await payload.updateGlobal({
  slug: "resume",
  overrideAccess: true,
  draft: false,
  data: {
    _status: "published",
    cv: {
      ...resume.cv,
      chapter: await chapter(resume.cv.chapter),
      portrait: (await media(resume.cv.portrait, resume.cv.portraitAlt))!,
      width: resume.cv.portraitWidth,
      height: resume.cv.portraitHeight,
    },
    services: {
      chapter: await chapter(resume.services.chapter),
      heading: resume.services.heading,
      items: await Promise.all(
        resume.services.items.map(async (s: { image: string; imageAlt: string }) => ({ ...s, image: (await media(s.image, s.imageAlt))! })),
      ),
    },
    vibe: {
      ...resume.vibe,
      chapter: await chapter(resume.vibe.chapter),
      tiles: await Promise.all(
        resume.vibe.tiles.map(async (t: { media: string; poster?: string | null; alt?: string }) => ({
          ...t,
          media: (await media(t.media, t.alt))!,
          poster: await media(t.poster),
        })),
      ),
    },
    thoughts: {
      ...resume.thoughts,
      chapter: await chapter(resume.thoughts.chapter),
      cards: await Promise.all(resume.thoughts.cards.map(async (c: { image: string; alt: string }) => ({ ...c, image: (await media(c.image, c.alt))! }))),
    },
    talk: { ...resume.talk, chapter: await chapter(resume.talk.chapter) },
  },
});

// Contact and privacy pages.
await payload.updateGlobal({ slug: "contact", overrideAccess: true, draft: false, data: { _status: "published", ...pagesSeed.contact } });
await payload.updateGlobal({
  slug: "privacy",
  overrideAccess: true,
  draft: false,
  data: {
    _status: "published",
    heading: pagesSeed.privacy.heading,
    updated: pagesSeed.privacy.updated,
    body: convertHTMLToLexical({
      editorConfig: richTextEditorConfig,
      html: pagesSeed.privacy.html,
      JSDOM,
    }),
  },
});

payload.logger.info(`Done: ${projects.length} projects, ${uploaded.size} files.`);
process.exit(0);
