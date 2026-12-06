import path from "node:path";
import { fileURLToPath } from "node:url";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Media } from "./cms/collections/Media";
import { Projects } from "./cms/collections/Projects";
import { Users } from "./cms/collections/Users";
import { Contact } from "./cms/globals/Contact";
import { Home } from "./cms/globals/Home";
import { Privacy } from "./cms/globals/Privacy";
import { Resume } from "./cms/globals/Resume";
import { Settings } from "./cms/globals/Settings";
import { Branding } from "./cms/globals/Branding";
import { databaseUrl } from "./cms/database";
import { publishEndpoints } from "./cms/publish/endpoint";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * The content editor (Payload). It runs with `npm run dev` at /admin and works on content/editor.db
 * (private to this computer). "Publish site" copies the content into content/payload.db, which is
 * committed with the uploads in public/media; the GitHub Pages build reads exactly that.
 */
export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    meta: { titleSuffix: " · Lawani St editor" },
    // "Publish site" in the top bar: commits the content and pushes it to GitHub (cms/publish).
    components: { actions: ["/cms/publish/PublishSite#PublishSite"] },
    // Side-by-side preview while editing. The local site shows your latest saved changes.
    livePreview: {
      breakpoints: [
        { label: "Phone", name: "phone", width: 390, height: 844 },
        { label: "Tablet", name: "tablet", width: 834, height: 1112 },
        { label: "Laptop", name: "laptop", width: 1440, height: 900 },
      ],
    },
  },
  collections: [Projects, Media, Users],
  globals: [Home, Resume, Contact, Privacy, Settings, Branding],
  endpoints: publishEndpoints,
  editor: lexicalEditor(),
  // The editor only runs on your computer, so a fixed fallback is fine; set PAYLOAD_SECRET to override.
  secret: process.env.PAYLOAD_SECRET || "lawani-st-local-editor",
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  db: sqliteAdapter({ client: { url: databaseUrl(path.resolve(dirname, "../content"), process.env.NEXT_PHASE_EXPORT === "1") } }),
  sharp,
  telemetry: false,
});
