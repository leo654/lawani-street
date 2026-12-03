/*
 * Arrows are set as Gridlite characters (the site's typeface) rather than drawn icons, so they share the
 * text's weight and pixel grid. One "→" is turned by CSS for every direction (gridlite-arrow-glyphs.css).
 */
type Direction = "right" | "left" | "down" | "up" | "up-right";

/** An arrow character; `className` carries the icon classes (size, placement) of the old SVG icon. */
export function ArrowGlyph({ className, direction }: { className: string; direction: Direction }) {
  return (
    <span className={`${className} ll-arrow-glyph ll-arrow-glyph--${direction}`} aria-hidden="true">
      <span className="ll-arrow-glyph__character">→</span>
    </span>
  );
}

/** The downward chevron on select menus. */
export function ChevronGlyph({ className }: { className: string }) {
  return (
    <span className={`${className} ll-arrow-glyph ll-arrow-glyph--chevron-down`} aria-hidden="true">
      <span className="ll-arrow-glyph__character">↓</span>
    </span>
  );
}
