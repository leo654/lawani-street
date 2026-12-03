/**
 * Text effects: splitting into words/letters, line grouping, hover shuffles and glyph decodes.
 *
 * Splitting is done here rather than with GSAP's SplitText because SplitText reverts by rewriting
 * innerHTML, which would swap out text nodes React still holds. This splitter keeps the original
 * nodes and puts them back when the scope is disposed.
 */
import { all, replaceNode, setAttr, addClass } from "./dom";
import { gsap } from "./gsap";
import type { Scope } from "./scope";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const NOT_SPLIT = "svg, img, video, picture, input, select, textarea, br, button, .mk-word";

export type SplitMode = "chars" | "words";

function wrapWords(scope: Scope, node: Element, chars: boolean): void {
  Array.from(node.childNodes).forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const parts = (child.textContent ?? "").split(/(\s+)/);
      if (!parts.some((part) => /\S/.test(part))) return;
      const pieces: Node[] = [];
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          pieces.push(document.createTextNode(" "));
          continue;
        }
        const word = document.createElement("span");
        word.className = "mk-word mk-mask";
        if (chars) {
          for (const character of Array.from(part)) {
            const span = document.createElement("span");
            span.className = "mk-char";
            span.textContent = character;
            word.appendChild(span);
          }
        } else {
          const inner = document.createElement("span");
          inner.className = "mk-line-inner";
          inner.textContent = part;
          word.appendChild(inner);
        }
        pieces.push(word);
      }
      replaceNode(scope, child as ChildNode, pieces);
      return;
    }
    if (child instanceof Element && !child.matches(NOT_SPLIT)) wrapWords(scope, child, chars);
  });
}

/** Wraps an element's words (and, for "chars", letters) in spans; undone with the scope. */
export function split(scope: Scope, node: HTMLElement, mode: SplitMode): HTMLElement {
  if (node.hasAttribute("data-mk-split")) return node;
  const label = (node.textContent ?? "").replace(/\s+/g, " ").trim();
  if (mode === "chars" && label && !node.querySelector("a, button") && !node.hasAttribute("aria-label")) {
    setAttr(scope, node, "aria-label", label);
  }
  wrapWords(scope, node, mode === "chars");
  if (mode === "chars" && node.hasAttribute("aria-label")) {
    all(".mk-word", node).forEach((word) => word.setAttribute("aria-hidden", "true"));
  }
  setAttr(scope, node, "data-mk-split", mode);
  addClass(scope, node, "mk-split");
  return node;
}

/** The inner spans of a words-split element, grouped by the line they sit on. */
export function groupLines(node: Element): HTMLElement[][] {
  const lines: HTMLElement[][] = [];
  let currentTop: number | null = null;
  let current: HTMLElement[] = [];
  all(".mk-word", node).forEach((word) => {
    const top = Math.round(word.getBoundingClientRect().top);
    const inner = word.firstElementChild as HTMLElement;
    if (currentTop === null || Math.abs(top - currentTop) < 6) {
      if (currentTop === null) currentTop = top;
      current.push(inner);
    } else {
      lines.push(current);
      current = [inner];
      currentTop = top;
    }
  });
  if (current.length) lines.push(current);
  return lines;
}

/** Changes an element's text, reusing its text node when it has just one. */
function setText(element: Element, value: string): void {
  const only = element.childNodes.length === 1 ? element.firstChild : null;
  if (only && only.nodeType === Node.TEXT_NODE) (only as Text).data = value;
  else element.textContent = value;
}

function shuffledString(text: string): string {
  const characters = Array.from(text);
  const letters = characters.filter((character) => /\S/.test(character));
  for (let index = letters.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [letters[index], letters[swap]] = [letters[swap], letters[index]];
  }
  let pointer = 0;
  return characters.map((character) => (/\S/.test(character) ? letters[pointer++] : character)).join("");
}

/** The element whose text a shuffle or decode rewrites: the control itself, or its plain label span. */
function plainTextTarget(node: Element | null): HTMLElement | null {
  if (!node) return null;
  if (node.childElementCount === 0) return (node.textContent ?? "").trim() ? (node as HTMLElement) : null;
  return (
    all("span, strong, em", node).find(
      (child) =>
        child.childElementCount === 0 &&
        (child.textContent ?? "").trim() &&
        child.getAttribute("aria-hidden") !== "true" &&
        !child.classList.contains("ll-visually-hidden"),
    ) ?? null
  );
}

const shuffling = new WeakMap<Element, number>();

/** The word's own letters jumble for a few beats, then settle. */
export function shuffleText(node: Element | null, options: { iterations?: number; speed?: number } = {}): void {
  const target = plainTextTarget(node);
  if (!target) return;
  const { iterations = 7, speed = 42 } = options;
  const original = target.getAttribute("data-mk-text-original") || target.textContent || "";
  target.setAttribute("data-mk-text-original", original);
  const host = target.closest("a, button") || target;
  if (!host.hasAttribute("aria-label") && host === target) target.setAttribute("aria-label", original.trim());

  const previous = shuffling.get(target);
  if (previous) clearTimeout(previous);
  let step = 0;
  const tick = () => {
    step += 1;
    if (step >= iterations || !target.isConnected) {
      setText(target, original);
      shuffling.delete(target);
      return;
    }
    setText(target, shuffledString(original));
    shuffling.set(target, window.setTimeout(tick, speed));
  };
  tick();
}

/** Random glyphs resolve into the real text, left to right. */
export function decodeText(node: Element | null, duration = 0.9): void {
  const target = plainTextTarget(node);
  if (!target) return;
  const original = target.getAttribute("data-mk-text-original") || target.textContent || "";
  target.setAttribute("data-mk-text-original", original);
  const characters = Array.from(original);
  const state = { progress: 0 };
  gsap.to(state, {
    progress: 1,
    duration,
    ease: "power2.out",
    onUpdate: () => {
      const fixed = Math.floor(state.progress * characters.length);
      setText(
        target,
        characters
          .map((character, index) =>
            index < fixed || /\s|\[|\]|\(|\)|\/|\.|,|:/.test(character) ? character : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length)),
          )
          .join(""),
      );
    },
    onComplete: () => setText(target, original),
    onInterrupt: () => setText(target, original),
  });
}
