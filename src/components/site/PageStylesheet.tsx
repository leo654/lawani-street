"use client";

import { useLayoutEffect } from "react";

const MARK = /^ll-css-(.+)$/;

/** The page a stylesheet belongs to, from the marker rule at its top (styles/entries/marks). */
function entryOf(sheet: CSSStyleSheet): string | null {
  try {
    const rules = sheet.cssRules;
    for (let i = 0; i < Math.min(rules.length, 4); i++) {
      const rule = rules[i];
      if (rule instanceof CSSStyleRule) {
        const match = MARK.exec(rule.selectorText);
        if (match) return match[1];
      }
    }
  } catch {
    // not readable (another origin): not one of ours
  }
  return null;
}

/**
 * Keeps only this page's stylesheet switched on. Each page's stylesheet carries the whole site's
 * styles in its own order, and the browser keeps the ones of pages seen earlier after an in-app page
 * change; left on, their rules would mix with this page's. Runs before the new page is painted.
 */
export default function PageStylesheet({ entry }: { entry: string }) {
  useLayoutEffect(() => {
    for (const sheet of Array.from(document.styleSheets)) {
      const owner = entryOf(sheet);
      if (owner) sheet.disabled = owner !== entry;
    }
  }, [entry]);
  return null;
}
