import type { Field, GlobalConfig } from "payload";

const size: Field[] = [
  { name: "width", type: "number", admin: { description: "Optional: the picture's own size is used when empty." } },
  { name: "height", type: "number" },
];

/** The slide's entry in the deck's chapter menu. */
const chapter: Field = {
  name: "chapter",
  type: "group",
  label: "Chapter menu",
  admin: { description: "Name and thumbnail in the deck's chapter menu." },
  fields: [
    {
      type: "row",
      fields: [{ name: "label", type: "text", required: true }, { name: "thumb", label: "Thumbnail", type: "upload", relationTo: "media", required: true }, ...size],
    },
  ],
};

/** The résumé deck (/pitchdeck and the "Meet the designer" overlay), slide by slide. */
export const Resume: GlobalConfig = {
  slug: "resume",
  label: "Résumé deck",
  admin: { group: "Content", livePreview: { url: "/pitchdeck" }, preview: () => "/pitchdeck" },
  access: { read: () => true },
  versions: { drafts: { autosave: { interval: 800 } } },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "1 · Résumé",
          name: "cv",
          fields: [
            chapter,
            { name: "name", type: "text", required: true },
            {
              type: "row",
              fields: [{ name: "portrait", type: "upload", relationTo: "media", required: true }, ...size],
            },
            {
              type: "row",
              fields: [
                { name: "email", type: "email", required: true },
                { name: "phone", type: "text", required: true },
              ],
            },
            {
              type: "row",
              fields: [
                { name: "linkedinUrl", label: "LinkedIn address", type: "text", required: true },
                { name: "linkedinLabel", label: "LinkedIn link text", type: "text", required: true },
              ],
            },
            { name: "headline", type: "text", required: true },
            { name: "summary", type: "textarea", required: true, admin: { description: "An empty line starts a new paragraph." } },
            {
              name: "education",
              type: "array",
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "label", type: "text", required: true, admin: { description: "e.g. BSc" } },
                    { name: "school", type: "text", required: true },
                    { name: "course", type: "text", required: true },
                  ],
                },
              ],
            },
            {
              name: "skills",
              type: "array",
              fields: [
                { name: "label", type: "text", required: true },
                { name: "value", type: "textarea", required: true },
              ],
            },
            {
              name: "experience",
              type: "array",
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "years", type: "text", required: true },
                    { name: "role", type: "text", required: true, admin: { description: "e.g. Kicksjoint — Creative Director" } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: "2 · What I do",
          name: "services",
          fields: [
            chapter,
            { name: "heading", type: "text", required: true },
            {
              name: "items",
              type: "array",
              admin: { description: "One tab per service." },
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "name", type: "text", required: true },
                    { name: "anchor", type: "text", required: true, admin: { description: "Short id, e.g. branding" } },
                    { name: "kicker", type: "text", required: true },
                  ],
                },
                { name: "line", type: "text", required: true },
                { name: "description", type: "textarea", required: true },
                {
                  type: "row",
                  fields: [{ name: "image", type: "upload", relationTo: "media", required: true }, ...size],
                },
                {
                  name: "engagements",
                  type: "array",
                  admin: { description: "Options in the Engagement menu; “Add to brief” opens the contact form with them." },
                  fields: [
                    {
                      type: "row",
                      fields: [
                        { name: "label", type: "text", required: true },
                        { name: "reason", type: "text", required: true, admin: { description: "Contact form project type." } },
                      ],
                    },
                  ],
                },
                { name: "included", type: "textarea", label: "What’s included", required: true },
                { name: "process", type: "textarea", label: "How it works", required: true },
                { name: "bestFor", type: "textarea", label: "Best for", required: true },
              ],
            },
          ],
        },
        {
          label: "3 · My vibe",
          name: "vibe",
          fields: [
            chapter,
            { name: "heading", type: "text", required: true },
            { name: "text", type: "textarea", required: true },
            {
              name: "tiles",
              type: "array",
              fields: [
                {
                  type: "row",
                  fields: [
                    {
                      name: "kind",
                      type: "select",
                      defaultValue: "image",
                      options: [
                        { label: "Picture", value: "image" },
                        { label: "Video", value: "video" },
                      ],
                    },
                    { name: "media", type: "upload", relationTo: "media", required: true },
                    { name: "poster", type: "upload", relationTo: "media", admin: { condition: (_, t) => t?.kind === "video" } },
                  ],
                },
                { type: "row", fields: [{ name: "alt", type: "text" }, ...size] },
              ],
            },
          ],
        },
        {
          label: "4 · Thoughts",
          name: "thoughts",
          fields: [
            chapter,
            { name: "heading", type: "text", required: true },
            { name: "topics", type: "text", hasMany: true },
            {
              name: "cards",
              type: "array",
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "title", type: "text", required: true },
                    { name: "slug", type: "text", required: true, admin: { description: "Case study address, e.g. ademi" } },
                  ],
                },
                { name: "copy", type: "textarea", required: true },
                { type: "row", fields: [{ name: "image", type: "upload", relationTo: "media", required: true }, { name: "alt", type: "text" }, ...size] },
              ],
            },
          ],
        },
        {
          label: "5 · Let’s talk",
          name: "talk",
          fields: [
            chapter,
            { name: "heading", type: "text", required: true },
            { name: "lead", type: "textarea", required: true },
            {
              name: "cities",
              type: "array",
              admin: { description: "World clocks. Time zones use names like Europe/Paris." },
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "name", type: "text", required: true },
                    { name: "timeZone", type: "text", required: true },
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
