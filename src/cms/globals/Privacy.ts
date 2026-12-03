import type { GlobalConfig } from "payload";

/** The privacy and cookie notice. */
export const Privacy: GlobalConfig = {
  slug: "privacy",
  label: "Privacy page",
  admin: { group: "Content", livePreview: { url: "/privacy" }, preview: () => "/privacy" },
  access: { read: () => true },
  versions: { drafts: { autosave: { interval: 800 } } },
  fields: [
    { name: "heading", type: "text", required: true },
    { name: "updated", type: "text", required: true, admin: { description: "e.g. Updated 26 November 2026" } },
    { name: "body", type: "richText", required: true },
  ],
};
