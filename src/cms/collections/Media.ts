import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CollectionConfig } from "payload";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(dirname, "../../../public/media");

/** Payload re-encodes these (to keep animation frames); the site keeps the uploaded bytes instead. */
const reencoded = new Set(["image/gif", "image/tiff", "image/webp"]);

/**
 * Pictures and videos. Files are stored in public/media and published with the site as they are,
 * so a picture appears on the site exactly as uploaded (export web-sized WebP/PNG/JPG and MP4).
 */
export const Media: CollectionConfig = {
  slug: "media",
  admin: {
    group: "Content",
    defaultColumns: ["filename", "alt", "updatedAt"],
    components: {
      edit: { editMenuItems: ["/cms/collections/ReplaceMediaMenuItem#ReplaceMediaMenuItem"] },
    },
  },
  access: { read: () => true },
  upload: {
    staticDir,
    mimeTypes: ["image/*", "video/*"],
    focalPoint: false,
    crop: false,
  },
  hooks: {
    beforeOperation: [
      async ({ args, operation, req }) => {
        const file = req.file;
        if ((operation === "create" || operation === "update") && file && reencoded.has(file.mimetype)) {
          req.context.originalUpload = file.tempFilePath ? await fs.readFile(file.tempFilePath) : file.data;
        }
        return args;
      },
    ],
    beforeChange: [
      ({ data, req }) => {
        const original = req.context.originalUpload as Buffer | undefined;
        if (original?.length) data.filesize = original.length;
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        const original = req.context.originalUpload as Buffer | undefined;
        if (original?.length && doc.filename) {
          await fs.writeFile(path.join(staticDir, doc.filename), original);
          delete req.context.originalUpload;
        }
        return doc;
      },
    ],
  },
  fields: [
    {
      name: "alt",
      type: "text",
      admin: { description: "Describes the picture for people using screen readers. Leave empty for decorative pictures." },
    },
  ],
};
