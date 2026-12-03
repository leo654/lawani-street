/*
 * Justified copy only where the line is long enough to carry it. The face is monospaced and set in
 * capitals, which browsers will not hyphenate, so a justified line of fewer than ~45 characters opens
 * wide gaps between words. Narrower paragraphs (phones, slim columns, small deck panels) set flush left
 * instead, and the centred intro under the Work title stays centred. Alignment never moves a line break,
 * so this is safe after text has been split for its reveal. Each paragraph is checked again whenever its
 * width changes.
 */
import type { Scope } from "../scope";

const JUSTIFIED_COPY = [
  ".cs-story__lead",
  ".cs-acc__text",
  ".cs-footer__copy",
  "#cookie-consent .cookie-consent__text",
  ".ll-manifesto__copy > p",
  "#services.ll-skill-sets .ll-skill-sets__copy",
  ".lwa-project__summary-copy",
  ".contact-form__privacy",
  ".cookie-privacy-page__content p",
  ".cookie-privacy-page__content li",
  ".lwa-hero__intro",
  "#resume .ll-deck-cv__intro p",
  "#what-i-do .ll-service-product__description",
  "#what-i-do .ll-service-product__details p",
  "#my-vibe .ll-deck-slide__vibe-copy > p",
  "#the-work .ll-culture-card__copy",
  "#lets-talk .ll-talk__lead",
].join(",");
const MIN_CHARACTERS = 45;

export function setupJustifiedCopy(scope: Scope): void {
  const blocks = new Set<HTMLElement>();
  const characterWidths = new Map<string, number>();

  const characterWidth = (style: CSSStyleDeclaration) => {
    const key = `${style.fontFamily}|${style.fontSize}|${style.fontWeight}|${style.letterSpacing}|${style.textTransform}`;
    if (!characterWidths.has(key)) {
      const probe = document.createElement("span");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = "position:absolute;top:0;left:-9999px;visibility:hidden;white-space:pre;pointer-events:none";
      Object.assign(probe.style, { fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight, letterSpacing: style.letterSpacing, textTransform: style.textTransform });
      probe.textContent = "0000000000";
      document.body.append(probe);
      characterWidths.set(key, probe.getBoundingClientRect().width / 10 || 1);
      probe.remove();
    }
    return characterWidths.get(key)!;
  };

  const align = (block: HTMLElement) => {
    const style = getComputedStyle(block);
    const width = block.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (!(width > 0)) return; // hidden (an inactive deck chapter): checked again when it appears
    const ragged = width / characterWidth(style) < MIN_CHARACTERS;
    if (ragged === block.hasAttribute("data-ragged")) return;
    if (ragged) {
      const alignment = block.matches(".lwa-hero__intro") ? "center" : "left";
      block.setAttribute("data-ragged", "");
      block.style.setProperty("text-align", alignment, "important");
      block.style.setProperty("text-align-last", alignment, "important");
    } else {
      block.removeAttribute("data-ragged");
      block.style.removeProperty("text-align");
      block.style.removeProperty("text-align-last");
    }
  };

  const resize = scope.observer(new ResizeObserver((entries) => entries.forEach((entry) => align(entry.target as HTMLElement))));
  const watch = (root: Document | Element) => {
    const found: HTMLElement[] = root instanceof HTMLElement && root.matches(JUSTIFIED_COPY) ? [root] : [];
    found.push(...Array.from(root.querySelectorAll<HTMLElement>(JUSTIFIED_COPY)));
    found.forEach((block) => {
      if (blocks.has(block)) return;
      blocks.add(block);
      resize.observe(block);
    });
  };
  watch(document);
  // The cookie banner arrives later.
  scope
    .observer(new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => node instanceof Element && watch(node)))))
    .observe(document.body, { childList: true });
  // Measured again once the webfont is in, in case the first measure used a fallback font.
  document.fonts?.ready.then(() => {
    if (scope.isDisposed) return;
    characterWidths.clear();
    blocks.forEach(align);
  });
}
