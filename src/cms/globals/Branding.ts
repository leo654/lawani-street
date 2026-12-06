import type { GlobalConfig } from "payload";

/** Core identity assets and the primary accent used across the public site. */
export const Branding: GlobalConfig = {
  slug: "branding",
  label: "Website branding",
  admin: { group: "Settings" },
  access: { read: () => true },
  fields: [
    {
      name: "logo",
      type: "upload",
      relationTo: "media",
      admin: { description: "Replaces the L mark in the floating website header. Use a square transparent image." },
    },
    {
      name: "contactPortrait",
      type: "upload",
      relationTo: "media",
      admin: { description: "Portrait shown beside the Get in touch link." },
    },
    {
      name: "accentColor",
      type: "text",
      defaultValue: "#ff4f12",
      validate: (value: unknown) => (typeof value === "string" && /^#[\da-fA-F]{6}$/.test(value) ? true : "Enter a 6-digit hex color, such as #ff4f12."),
      admin: { description: "Primary highlight color used by buttons and links (6-digit hex)." },
    },
  ],
};
