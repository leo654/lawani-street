import { asset } from "@/lib/site";

const faces = [
  { family: "Gridlite", file: "GridlitePEVFWeb-All.woff2", format: "woff2-variations", weight: "100 900" },
  { family: "Campton", file: "camptonbook-webfont.woff2", format: "woff2", weight: "400" },
  { family: "Campton", file: "camptonbold-webfont.woff2", format: "woff2", weight: "600" },
  { family: "Campton", file: "camptonextrabold-webfont.woff2", format: "woff2", weight: "800" },
];

/**
 * The site's @font-face rules. They live here rather than in the stylesheets so the font URLs carry
 * the base path and match the preload link exactly (one download, no flash of fallback type).
 */
export default function FontFaces() {
  const css = [
    ...faces.map(
      (f) =>
        `@font-face{font-family:"${f.family}";src:url("${asset(`assets/fonts/${f.file}`)}") format("${f.format}");font-style:normal;font-weight:${f.weight};font-display:swap}`,
    ),
    `@font-face{font-family:"AuxMono-Regular";src:url("${asset("assets/fonts/AuxMono-Regular.woff")}") format("woff"),url("${asset("assets/fonts/AuxMono-Regular.woff2")}") format("woff2");font-style:normal;font-weight:800;font-display:swap}`,
  ].join("");
  return (
    <>
      <link rel="preload" href={asset("assets/fonts/GridlitePEVFWeb-All.woff2")} as="font" type="font/woff2" crossOrigin="" />
      <style dangerouslySetInnerHTML={{ __html: css }} />
    </>
  );
}
