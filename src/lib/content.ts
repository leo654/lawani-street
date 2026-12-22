/**
 * Reads the site's content from the editor (Payload's Local API) and shapes it for the components.
 * Pages are built from published content only.
 */
import config from "@payload-config";
import type { Metadata, Viewport } from "next";
import { getPayload } from "payload";
import { cache } from "react";
import type { Branding, Contact, Home, Media, Privacy, Project, Resume, Setting } from "@/payload-types";
import { SITE_URL, asset } from "@/lib/site";

export type Img = { src: string; width: number; height: number; alt: string };

export type GalleryItem =
  | { kind: "image"; image: Img; loading: "lazy" | "eager"; fetchPriority?: "high" | "low"; figureClass?: string }
  | { kind: "video"; src: string; type: string; poster?: string; width?: number; height?: number; preload: "none" | "metadata" }
  | { kind: "embed"; src: string; title: string; figureClass?: string }
  | { kind: "component"; component: "tyol-logo" };

export type GalleryRow =
  | { kind: "feature"; item: GalleryItem; rowClass?: string }
  | { kind: "pair"; shape: "normal" | "square" | "landscape"; left: GalleryItem; right: GalleryItem };

export type ProjectView = {
  slug: string;
  title: string;
  summary: string;
  fields: string[];
  disciplines: string[];
  /** YYYY-MM */
  date: string;
  mark: Img;
  panel: Img;
  listGallery: (Img & { plain: boolean })[];
  story: { heading: string; text: string; formattedText?: NonNullable<NonNullable<Project["story"]>[number]["formattedText"]> | null }[];
  opening: GalleryItem;
  gallery: GalleryRow[];
};

const cms = cache(() => getPayload({ config }));

/**
 * On your computer (`npm run dev`) the site shows your latest saved changes, drafts included, so it
 * works as a preview. The static build for the live site only uses published content.
 */
const preview = process.env.NODE_ENV === "development";

/** Address of an uploaded file, relative like every other link on the site. */
export function mediaUrl(doc: Media | number | null | undefined): string {
  if (!doc || typeof doc === "number" || !doc.filename) return "";
  return `media/${encodeURIComponent(doc.filename)}`;
}

function img(doc: Media | number | null | undefined, alt?: string | null, size?: { width?: number | null; height?: number | null }): Img {
  const m = doc && typeof doc === "object" ? doc : undefined;
  return {
    src: mediaUrl(m),
    width: size?.width ?? m?.width ?? 0,
    height: size?.height ?? m?.height ?? 0,
    alt: alt ?? m?.alt ?? "",
  };
}

type RawItem = NonNullable<Project["opening"]>;

function item(raw: RawItem): GalleryItem {
  switch (raw.kind) {
    case "video": {
      const m = raw.media && typeof raw.media === "object" ? raw.media : undefined;
      return {
        kind: "video",
        src: mediaUrl(m),
        type: m?.mimeType ?? "video/mp4",
        poster: mediaUrl(raw.poster) || undefined,
        width: raw.width ?? undefined,
        height: raw.height ?? undefined,
        preload: raw.preload ?? "none",
      };
    }
    case "embed":
      return { kind: "embed", src: raw.embedUrl ?? "", title: raw.embedTitle ?? "", figureClass: raw.figureClass ?? undefined };
    case "component":
      return { kind: "component", component: raw.component ?? "tyol-logo" };
    default:
      return {
        kind: "image",
        image: img(raw.media, raw.alt, raw),
        loading: raw.loading ?? "lazy",
        fetchPriority: raw.fetchPriority ?? undefined,
        figureClass: raw.figureClass ?? undefined,
      };
  }
}

function toView(p: Project): ProjectView {
  return {
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    fields: p.fields ?? [],
    disciplines: p.disciplines ?? [],
    date: p.date.slice(0, 7),
    mark: img(p.mark, ""),
    panel: img(p.panel, ""),
    listGallery: (p.listGallery ?? []).map((g) => ({ ...img(g.image, g.alt), plain: Boolean(g.plain) })),
    story: (p.story ?? [])
      .filter((section) => !["inner world", "visual world"].includes(section.heading.trim().toLowerCase()))
      .map((s) => ({ heading: s.heading, text: s.text ?? "", formattedText: s.formattedText })),
    opening: item(p.opening),
    gallery: (p.gallery ?? []).map((row) =>
      row.blockType === "pair"
        ? { kind: "pair", shape: row.shape ?? "normal", left: item(row.left), right: item(row.right) }
        : { kind: "feature", item: item(row.item), rowClass: row.rowClass ?? undefined },
    ),
  };
}

const getProjectDocs = cache(async () => {
  const payload = await cms();
  const { docs } = await payload.find({
    collection: "projects",
    where: preview ? undefined : { _status: { equals: "published" } },
    draft: preview,
    sort: "_order",
    limit: 200,
    depth: 2,
  });
  return docs;
});

/** Every published project, in the editor's order. */
export const getProjects = cache(async () =>
  (await getProjectDocs())
    // A newly-created draft can briefly be empty while its autosave runs. It has no route yet.
    .filter((project) => Boolean(project.title && project.slug && project.summary && project.date))
    .map(toView),
);

/** Projects assigned to the homepage's expanding work list, in the order chosen in the Home editor. */
export const getHomepageWorkProjects = cache(async () => {
  const [docs, home] = await Promise.all([getProjectDocs(), getHome()]);
  const projects = docs.filter((project) => Boolean(project.title && project.slug && project.summary && project.date));
  const assignments = home.workIndex?.projects ?? [];
  const assignedIds = assignments.map((project) => String(typeof project === "object" ? project.id : project));
  const byId = new Map(projects.map((project) => [String(project.id), project]));
  const selected = assignedIds.length ? assignedIds.map((id) => byId.get(id)).filter((project): project is Project => Boolean(project)) : projects;
  const limit = Math.max(0, Math.floor(home.workIndex?.limit ?? 0));
  return (limit > 0 ? selected.slice(0, limit) : selected).map(toView);
});

export type ReelSlide = {
  slug: string;
  title: string;
  year: string;
  fields: string[];
  tag: string;
  statement: string;
  /** The full-screen picture, and the still under a video. */
  image: Img | null;
  video: { src: string; type: string } | null;
  card: Img | null;
};

export type CaseReelView = {
  sectionNote: string;
  label: string;
  hint: string;
  buttonLabel: string;
  cardLabel: string;
  slides: ReelSlide[];
};

const filled = (value: string | null | undefined) => (value && value.trim() ? value.trim() : "");
const picture = (doc: Media | number | null | undefined): Img | null => (doc && typeof doc === "object" && doc.filename ? img(doc) : null);

/**
 * The "Selected work" reel under About (Home editor, Selected work tab). Its cases are the ones chosen
 * there, or the Homepage work projects when none are; any field left empty uses the project's own.
 */
export const getCaseReel = cache(async (): Promise<CaseReelView> => {
  const [home, projects, homepage] = await Promise.all([getHome(), getProjects(), getHomepageWorkProjects()]);
  const reel = home.reel ?? {};
  const bySlug = new Map(projects.map((project) => [project.slug, project]));
  const docs = await getProjectDocs();
  const slugById = new Map(docs.map((doc) => [String(doc.id), doc.slug]));

  const chosen = (reel.slides ?? [])
    .map((slide) => {
      const id = typeof slide.project === "object" ? slide.project?.id : slide.project;
      const project = bySlug.get(slugById.get(String(id)) ?? "");
      return project ? { project, slide } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  const entries = chosen.length ? chosen : homepage.map((project) => ({ project, slide: null }));

  const slides = entries.map(({ project, slide }): ReelSlide => {
    const openingImage = project.opening.kind === "image" && project.opening.image.src ? project.opening.image : null;
    const video = slide?.video && typeof slide.video === "object" && slide.video.filename ? slide.video : null;
    return {
      slug: project.slug,
      title: project.title,
      year: project.date.slice(0, 4),
      fields: project.fields,
      tag: filled(slide?.tag) || project.fields[0] || project.disciplines[0] || "",
      statement: filled(slide?.statement) || project.summary,
      image: picture(slide?.image) ?? (project.panel.src ? project.panel : openingImage),
      video: video ? { src: mediaUrl(video), type: video.mimeType ?? "video/mp4" } : null,
      card: picture(slide?.cardImage) ?? (project.mark.src ? project.mark : openingImage ?? (project.panel.src ? project.panel : null)),
    };
  });

  return {
    sectionNote: filled(reel.sectionNote) || "Selected work",
    label: filled(reel.label) || "[ Selected work ]",
    hint: filled(reel.hint) || "Scroll to explore",
    buttonLabel: filled(reel.buttonLabel) || "View case study",
    cardLabel: filled(reel.cardLabel) || "Case study",
    slides,
  };
});

/** One project with its case number and the project that follows it. */
export async function getProject(slug: string) {
  const projects = await getProjects();
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) throw new Error(`Unknown project: ${slug}`);
  return { project: projects[index], number: String(index + 1).padStart(2, "0"), next: projects[(index + 1) % projects.length] };
}

export const getSettings = cache(async (): Promise<Setting> => (await cms()).findGlobal({ slug: "settings", depth: 1, draft: preview }));
export const getBranding = cache(async (): Promise<Branding> => (await cms()).findGlobal({ slug: "branding", depth: 1 }));

export const getHome = cache(async (): Promise<Home> => (await cms()).findGlobal({ slug: "home", depth: 1, draft: preview }));

export const getContact = cache(async (): Promise<Contact> => (await cms()).findGlobal({ slug: "contact", depth: 1, draft: preview }));
export const getResume = cache(async (): Promise<Resume> => (await cms()).findGlobal({ slug: "resume", depth: 1, draft: preview }));
export const getPrivacy = cache(async (): Promise<Privacy> => (await cms()).findGlobal({ slug: "privacy", depth: 1, draft: preview }));

type Seo = { title: string; description: string; socialDescription?: string | null; image?: Media | number | null; imageAlt?: string | null; themeColor?: string | null };

/** Title, description, canonical address and link previews for a page. `path` is omitted for the 404 page. */
export function buildMetadata(seo: Seo, path?: string, type: "website" | "article" = "website"): Metadata {
  const url = path ? `${SITE_URL}${path}` : undefined;
  const file = seo.image && typeof seo.image === "object" ? seo.image : undefined;
  const image = file ? `${SITE_URL}/${mediaUrl(file)}` : `${SITE_URL}/assets/img/og-home.jpg`;
  const social = seo.socialDescription || seo.description;
  return {
    title: seo.title,
    description: seo.description,
    authors: [{ name: "Lawani St" }],
    robots: path ? "index, follow" : "noindex, follow",
    alternates: url ? { canonical: url } : undefined,
    openGraph: url
      ? { title: seo.title, description: social, type, url, siteName: "Lawani St", images: [{ url: image, width: 1200, height: 630, alt: seo.imageAlt ?? undefined }] }
      : undefined,
    twitter: url ? { card: "summary_large_image", title: seo.title, description: social, images: [image] } : undefined,
    icons: {
      shortcut: asset("assets/site/shared/images/fav-EAe0la2u.ico"),
      apple: [{ url: asset("assets/site/shared/images/apple-touch-icon-CO_I9BEC.png"), sizes: "60x60" }],
      icon: [
        { url: asset("assets/site/shared/images/favicon-32x32-W3W6bYt6.png"), sizes: "32x32", type: "image/png" },
        { url: asset("assets/site/shared/images/favicon-16x16-CEw2wVgT.png"), sizes: "16x16", type: "image/png" },
      ],
    },
    manifest: asset("assets/media/site-Bm5dm1HD.webmanifest"),
  };
}

export function buildViewport(themeColor?: string | null): Viewport {
  return { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: themeColor ?? "#efeee8" };
}

/** Metadata for one of the fixed pages, from the editor's Settings › Search & sharing. */
export async function pageMetadata(key: keyof Setting["seo"], path?: string): Promise<Metadata> {
  return buildMetadata((await getSettings()).seo[key], path);
}

export async function pageViewport(key: keyof Setting["seo"]): Promise<Viewport> {
  return buildViewport((await getSettings()).seo[key].themeColor);
}
