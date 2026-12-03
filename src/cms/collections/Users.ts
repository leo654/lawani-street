import type { CollectionConfig } from "payload";

/** People who can sign in to the editor at /admin. The first visit asks you to create one. */
export const Users: CollectionConfig = {
  slug: "users",
  auth: true,
  admin: { useAsTitle: "email", group: "Settings" },
  fields: [],
};
