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

/** The home page's sections and the projects featured on its index. */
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
          label: "Homepage work",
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
                description: "Controls the expanding Featured Work list on the homepage (/). Choose projects to show only those projects, in this order. Leave empty to include all projects. To edit row pictures, open a project under Content > Projects and use its Featured Work tab. Drafts appear only in the local preview.",
              },
            },
            {
              name: "limit",
              label: "Maximum projects",
              type: "number",
              min: 0,
              max: 200,
              defaultValue: 0,
              admin: { step: 1, description: "Maximum number of projects shown in the homepage list. Applies after your selection; with no selection, it caps the full project list. Set to 0 for no cap." },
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
            { name: "heading", type: "text", required: true },
            lines("text", "Text", "An empty line starts a new paragraph."),
            { name: "resumeLabel", type: "text", required: true },
          ],
        },
        {
          label: "Selected work",
          name: "reel",
          description:
            "The full-screen section under About: the About section lifts away and each case wipes up over the last as the page scrolls. Every field is optional; an empty one uses the project's own content.",
          fields: [
            {
              type: "row",
              fields: [
                { name: "sectionNote", type: "text", admin: { placeholder: "Selected work", description: "Shown in the header while this section is on screen." } },
                { name: "label", type: "text", admin: { placeholder: "[ Selected work ]", description: "Small label under the line, left." } },
              ],
            },
            {
              type: "row",
              fields: [
                { name: "hint", type: "text", admin: { placeholder: "Scroll to explore", description: "Small line at the foot of the screen." } },
                { name: "buttonLabel", type: "text", admin: { placeholder: "View case study", description: "The button on every case." } },
                { name: "cardLabel", type: "text", admin: { placeholder: "Case study", description: "The link line on the card." } },
              ],
            },
            {
              name: "slides",
              label: "Cases",
              labels: { singular: "Case", plural: "Cases" },
              type: "array",
              admin: {
                initCollapsed: true,
                description:
                  "The cases, in this order. Leave empty to show the Homepage work projects. For each case, an empty field uses the project's own: Summary for the statement, first Field for the tag, Panel for the picture, Mark for the card.",
              },
              fields: [
                { name: "project", type: "relationship", relationTo: "projects", required: true, admin: { description: "Title, year and the case study link come from here." } },
                { name: "statement", type: "textarea", admin: { description: "The big text. Empty: the project's Summary." } },
                { name: "tag", type: "text", admin: { description: "The orange tag. Empty: the project's first Field." } },
                {
                  type: "row",
                  fields: [
                    { name: "image", label: "Picture", type: "upload", relationTo: "media", filterOptions: { mimeType: { contains: "image" } }, admin: { description: "Full-screen picture, landscape. Also the still before a video plays. Empty: the project's Panel." } },
                    { name: "video", type: "upload", relationTo: "media", filterOptions: { mimeType: { contains: "video" } }, admin: { description: "Optional. Plays full-screen instead of the picture, muted and looping. Landscape MP4, about 1920 px wide and ideally under 10 MB." } },
                    { name: "cardImage", label: "Card picture", type: "upload", relationTo: "media", filterOptions: { mimeType: { contains: "image" } }, admin: { description: "The small picture on the card. Empty: the project's Mark." } },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
