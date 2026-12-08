import type { Field, GlobalConfig } from "payload";

const sectionNote: Field = {
  name: "sectionNote",
  type: "text",
  admin: { description: "Shown in the header while this section is on screen." },
};

/** A looping, muted video with its still. */
const video = (name: string, label: string, extra: Field[] = []): Field => ({
  name,
  label,
  type: "group",
  fields: [
    {
      type: "row",
      fields: [
        { name: "file", type: "upload", relationTo: "media", required: true },
        { name: "poster", type: "upload", relationTo: "media", admin: { description: "Still shown before it plays." } },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "width", type: "number" },
        { name: "height", type: "number" },
      ],
    },
    ...extra,
  ],
});

const lines = (name: string, label: string, description: string): Field => ({
  name,
  label,
  type: "textarea",
  required: true,
  admin: { description },
});

/** The home page's sections (the project list comes from Projects). */
export const Home: GlobalConfig = {
  slug: "home",
  label: "Home page",
  admin: { group: "Content", livePreview: { url: "/" }, preview: () => "/" },
  access: { read: () => true },
  versions: { drafts: { autosave: { interval: 800 } } },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Opening",
          name: "hero",
          fields: [
            sectionNote,
            { name: "titleLines", type: "text", hasMany: true, required: true, admin: { description: "The big title, one entry per line." } },
            {
              type: "row",
              fields: [
                { name: "stat", type: "text", required: true, admin: { description: "e.g. 200+ Projects" } },
                { name: "followLabel", type: "text", required: true },
              ],
            },
            {
              name: "socials",
              type: "array",
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "label", type: "text", required: true },
                    { name: "url", type: "text", required: true },
                    { name: "network", type: "text", required: true, admin: { description: "Style name, e.g. instagram" } },
                  ],
                },
              ],
            },
            {
              type: "row",
              fields: [
                { name: "video", type: "upload", relationTo: "media", required: true, admin: { description: "Background video." } },
                { name: "poster", type: "upload", relationTo: "media" },
                { name: "showreel", type: "upload", relationTo: "media", required: true, admin: { description: "Full showreel that opens on click." } },
              ],
            },
          ],
        },
        {
          label: "Work index",
          name: "workIndex",
          fields: [
            {
              name: "projects",
              label: "Projects to show",
              type: "relationship",
              relationTo: "projects",
              hasMany: true,
              admin: {
                isSortable: true,
                description: "Use a custom list only when you want specific projects. Selected projects are the only ones shown, in this order. To apply the maximum to the full index, clear every selection. Drafts appear only in the local preview.",
              },
            },
            {
              name: "limit",
              label: "Maximum projects",
              type: "number",
              min: 0,
              max: 200,
              defaultValue: 0,
              admin: { step: 1, description: "Maximum total projects shown on /work. With no custom selection, this caps the full published project list. With a custom selection, it caps only those projects. Set to 0 for no cap." },
            },
          ],
        },
        {
          label: "Expertise",
          name: "services",
          fields: [
            sectionNote,
            lines("heading", "Heading", "Line breaks are kept."),
            { name: "eyebrow", type: "text", required: true },
            lines("copy", "Text", "An empty line starts a new paragraph."),
            { name: "email", type: "email", required: true, admin: { description: "The arrow button emails this address." } },
            {
              name: "categories",
              type: "array",
              admin: { description: "Each area, with its skills. These also appear under Expertise in the menu." },
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "title", type: "text", required: true },
                    { name: "anchor", type: "text", required: true, admin: { description: "Link name, e.g. service-branding" } },
                  ],
                },
                { name: "items", type: "text", hasMany: true, required: true },
              ],
            },
          ],
        },
        {
          label: "Clients",
          name: "clients",
          fields: [
            {
              name: "logos",
              type: "array",
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "image", type: "upload", relationTo: "media", required: true },
                    { name: "name", type: "text", required: true },
                    { name: "width", type: "number", required: true },
                    { name: "height", type: "number", required: true },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: "About",
          name: "about",
          fields: [
            sectionNote,
            { name: "label", type: "text", required: true },
            {
              name: "photo",
              type: "group",
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "image", type: "upload", relationTo: "media", required: true },
                    { name: "width", type: "number" },
                    { name: "height", type: "number" },
                  ],
                },
              ],
            },
            video("avatar", "Avatar video", [{ name: "label", type: "text" }]),
            video("swatch", "Colour swatch video"),
            video("portrait", "Portrait video", [{ name: "label", type: "text" }]),
            {
              name: "cup",
              type: "group",
              label: "3D cup",
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "sleeveTop", type: "text", required: true },
                    { name: "sleeveBottom", type: "text", required: true },
                  ],
                },
                { name: "label", type: "text", required: true, admin: { description: "Description for screen readers." } },
              ],
            },
            { name: "heading", type: "text", required: true },
            lines("text", "Text", "An empty line starts a new paragraph."),
            { name: "resumeLabel", type: "text", required: true },
          ],
        },
      ],
    },
  ],
};
