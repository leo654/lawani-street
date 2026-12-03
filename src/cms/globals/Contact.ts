import type { GlobalConfig } from "payload";

/** The contact page's words and the project types in its form. The email address is in Settings. */
export const Contact: GlobalConfig = {
  slug: "contact",
  label: "Contact page",
  admin: { group: "Content", livePreview: { url: "/contact" }, preview: () => "/contact" },
  access: { read: () => true },
  versions: { drafts: { autosave: { interval: 800 } } },
  fields: [
    {
      type: "row",
      fields: [
        { name: "kicker", type: "text", required: true },
        { name: "heading", type: "text", required: true },
      ],
    },
    { name: "emailIntro", type: "text", required: true, admin: { description: "Before the email address, e.g. “Or just write:”" } },
    { name: "projectTypes", type: "text", hasMany: true, required: true, admin: { description: "Choices in the “Reason” menu." } },
    {
      type: "row",
      fields: [
        { name: "submitLabel", type: "text", required: true },
        { name: "reassurance", type: "text", required: true },
      ],
    },
    { name: "privacyNote", type: "text", required: true },
  ],
};
