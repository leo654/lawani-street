import { ArrowGlyph } from "./Glyph";

/** The diagonal arrow used on buttons and links across the site. */
export default function ArrowIcon({ size = "sm" }: { size?: "sm" | "md"; focusable?: boolean }) {
  return <ArrowGlyph className={`ll-icon${size === "sm" ? " ll-icon--sm" : ""} ll-icon--arrow-up-right`} direction="up-right" />;
}
