import type { Field } from "payload";

/** Title, description and link preview for one page. */
export function seoGroup(name: string, label: string): Field {
  return {
    name,
    label,
    type: "group",
    fields: [
      { name: "title", type: "text", required: true },
      { name: "description", type: "textarea", required: true },
      { name: "socialDescription", type: "textarea", admin: { description: "Link preview text, if different." } },
      {
        type: "row",
        fields: [
          { name: "image", type: "upload", relationTo: "media", admin: { description: "Link preview picture, 1200 × 630." } },
          { name: "imageAlt", type: "text" },
        ],
      },
      { name: "themeColor", type: "text", admin: { description: "Browser bar colour on phones, e.g. #efeee8." } },
    ],
  };
}
