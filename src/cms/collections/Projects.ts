import type { Block, CollectionConfig, Field } from "payload";

/** One picture, video, embedded animation or built-in animation inside a gallery row. */
const galleryItem: Field[] = [
  {
    name: "kind",
    type: "select",
    required: true,
    defaultValue: "image",
    options: [
      { label: "Picture", value: "image" },
      { label: "Video (plays muted, on loop)", value: "video" },
      { label: "Embedded page (animation)", value: "embed" },
      { label: "Built-in animation", value: "component" },
    ],
  },
  {
    name: "media",
    type: "upload",
    relationTo: "media",
    admin: { condition: (_, item) => item?.kind === "image" || item?.kind === "video" },
  },
  {
    type: "row",
    admin: { condition: (_, item) => item?.kind === "video" || item?.kind === "image" },
    fields: [
      { name: "width", type: "number", admin: { description: "Size in pixels. Needed for videos; for pictures only to override the file's own shape." } },
      { name: "height", type: "number" },
    ],
  },
  {
    type: "row",
    admin: { condition: (_, item) => item?.kind === "video" },
    fields: [
      {
        name: "preload",
        type: "select",
        defaultValue: "none",
        options: [
          { label: "Nothing until it plays", value: "none" },
          { label: "Length and size only", value: "metadata" },
        ],
      },
    ],
  },
  {
    name: "poster",
    type: "upload",
    relationTo: "media",
    admin: { condition: (_, item) => item?.kind === "video", description: "Still shown before the video plays." },
  },
  {
    name: "alt",
    type: "text",
    admin: {
      condition: (_, item) => item?.kind === "image",
      description: "Overrides the picture's own description here.",
    },
  },
  {
    type: "row",
    admin: { condition: (_, item) => item?.kind === "image" },
    fields: [
      {
        name: "loading",
        type: "select",
        defaultValue: "lazy",
        options: [
          { label: "When scrolled near (lazy)", value: "lazy" },
          { label: "Straight away (eager)", value: "eager" },
        ],
      },
      {
        name: "fetchPriority",
        type: "select",
        options: [
          { label: "High", value: "high" },
          { label: "Low", value: "low" },
        ],
        admin: { description: "Leave empty unless a picture should load before or after the others." },
      },
    ],
  },
  {
    type: "row",
    admin: { condition: (_, item) => item?.kind === "embed" },
    fields: [
      { name: "embedUrl", type: "text", label: "Page address", admin: { description: "For example bpm3.html?embed=1" } },
      { name: "embedTitle", type: "text", label: "Title (for screen readers)" },
    ],
  },
  {
    name: "component",
    type: "select",
    options: [{ label: "TYOL logo animation", value: "tyol-logo" }],
    admin: { condition: (_, item) => item?.kind === "component" },
  },
  {
    name: "figureClass",
    type: "text",
    admin: { description: "Extra style class on the frame (advanced).", condition: (_, item) => item?.kind === "embed" },
  },
];

const feature: Block = {
  slug: "feature",
  labels: { singular: "Full-width row", plural: "Full-width rows" },
  fields: [
    { name: "item", type: "group", label: false, fields: galleryItem },
    { name: "rowClass", type: "text", admin: { description: "Extra style class on the row (advanced)." } },
  ],
};

const pair: Block = {
  slug: "pair",
  labels: { singular: "Two-up row", plural: "Two-up rows" },
  fields: [
    {
      name: "shape",
      type: "select",
      defaultValue: "normal",
      options: [
        { label: "Normal", value: "normal" },
        { label: "Square", value: "square" },
        { label: "Landscape", value: "landscape" },
      ],
    },
    { name: "left", type: "group", fields: galleryItem },
    { name: "right", type: "group", fields: galleryItem },
  ],
};

/** A case study: everything on its page, its row on the home page and its line in the work index. */
export const Projects: CollectionConfig = {
  slug: "projects",
  orderable: true,
  admin: {
    group: "Content",
    useAsTitle: "title",
    defaultColumns: ["title", "fields", "date", "_status"],
    description: "Open a project to edit or delete it. Drag to reorder: the order sets case numbers and which project comes next.",
    livePreview: { url: ({ data }) => `/${data?.slug ?? ""}` },
    preview: (doc) => `/${doc?.slug ?? ""}`,
  },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  versions: { drafts: { autosave: { interval: 800 } } },
  defaultSort: "_order",
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { position: "sidebar", description: "The page address, e.g. vatug for /vatug." },
    },
    {
      name: "date",
      type: "date",
      required: true,
      admin: { position: "sidebar", date: { pickerAppearance: "monthOnly", displayFormat: "MMMM yyyy" } },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "Overview",
          fields: [
            { name: "summary", type: "textarea", required: true, admin: { description: "One line on the home page list." } },
            {
              name: "fields",
              type: "text",
              hasMany: true,
              admin: {
                description: "Tags on the home page list and the work index, e.g. Branding, Digital.",
                // Shown as "Branding · Digital" in the project list (cms/admin/TagsCell).
                components: { Cell: "/cms/admin/TagsCell#TagsCell" },
              },
            },
            {
              name: "disciplines",
              type: "text",
              hasMany: true,
              admin: { description: "Tags on the case study and on “next project” cards." },
            },
            {
              type: "row",
              fields: [
                { name: "mark", type: "upload", relationTo: "media", required: true, admin: { description: "Logo or mark at the top of the case study; also the “next project” thumbnail and the card in the home page’s Selected work section." } },
                { name: "panel", type: "upload", relationTo: "media", required: true, admin: { description: "Large picture on the “next project” panel; also the full-screen picture in the home page’s Selected work section, unless one is set there." } },
              ],
            },
          ],
        },
        {
          label: "Featured Work",
          fields: [
            {
              name: "listGallery",
              label: "Featured Work images",
              type: "array",
              admin: { description: "Images shown when this project expands in the homepage Featured Work list. The first image is also the row preview." },
              fields: [
                { name: "image", type: "upload", relationTo: "media", required: true },
                { name: "alt", type: "text", admin: { description: "Overrides the picture's own description here." } },
                { name: "plain", type: "checkbox", label: "Show without frame" },
              ],
            },
          ],
        },
        {
          label: "Story",
          fields: [
            {
              name: "story",
              type: "array",
              admin: { description: "The written case study, shown as an accordion. The first section starts open." },
              fields: [
                { name: "heading", type: "text", required: true },
                { name: "text", label: "Plain text fallback", type: "textarea", admin: { hidden: true } },
                {
                  name: "formattedText",
                  label: "Story text",
                  type: "richText",
                  required: true,
                  admin: { description: "Format with the toolbar: bold, italic, headings, lists, links, and paragraph alignment including justify." },
                },
              ],
            },
          ],
        },
        {
          label: "Pictures",
          fields: [
            { name: "opening", type: "group", label: "Opening picture or video", fields: galleryItem },
            { name: "gallery", type: "blocks", blocks: [feature, pair] },
          ],
        },
        {
          label: "Search & sharing",
          name: "seo",
          fields: [
            { name: "title", type: "text", admin: { description: "Browser tab and search title." } },
            { name: "description", type: "textarea" },
            { name: "socialDescription", type: "textarea", admin: { description: "Link preview text, if different." } },
            { name: "image", type: "upload", relationTo: "media", admin: { description: "Link preview picture, 1200 × 630." } },
            { name: "imageAlt", type: "text" },
          ],
        },
      ],
    },
  ],
};
