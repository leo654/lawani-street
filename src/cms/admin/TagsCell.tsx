import type { DefaultCellComponentProps } from "payload";

/** List-view cell for tag fields (text, many values): "Branding · Digital" instead of raw JSON. */
export function TagsCell({ cellData }: DefaultCellComponentProps) {
  const tags = Array.isArray(cellData) ? cellData.filter((tag): tag is string => typeof tag === "string" && tag !== "") : [];
  return <span>{tags.length ? tags.join(" · ") : "—"}</span>;
}
