import { JSDOM } from "jsdom";
import { convertHTMLToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { getPayload } from "payload";
import config from "../src/payload.config";

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHTML = (value: string) => value.replace(/[&<>"']/g, (character) => entities[character]);
const toHTML = (value: string) =>
  value
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${escapeHTML(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");

const payload = await getPayload({ config });
const resolvedConfig = await config;
const editorConfig = await editorConfigFactory.default({ config: resolvedConfig });
const { docs } = await payload.find({ collection: "projects", limit: 500, draft: false, overrideAccess: true });
let migrated = 0;

for (const project of docs) {
  const story = (project.story ?? []).map((section) => {
    if (section.formattedText) return section;
    migrated += 1;
    return {
      ...section,
      formattedText: convertHTMLToLexical({ editorConfig, html: toHTML(section.text ?? ""), JSDOM }),
    };
  });
  if (story.some((section, index) => section !== project.story?.[index])) {
    await payload.update({
      collection: "projects",
      id: project.id,
      overrideAccess: true,
      draft: false,
      data: { story },
    });
  }
}

payload.logger.info(`Converted ${migrated} story sections to formatted text.`);
process.exit(0);
