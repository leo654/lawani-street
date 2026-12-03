"use client";

import { gsap } from "./gsap";
import { finePointer, reducedMotion } from "./runtime";
import { useMotion } from "./useMotion";

/*
 * The cursor. The real pointer stays visible; a small brand-orange square trails it as an accent
 * (a soft, frame-rate independent ease) and changes calmly with what it is over:
 *   buttons   → the square fades away; the button's own hover takes over
 *   highlight → text links and menu rows: it swells into a large, faint square
 *   label     → a word tag centred on the pointer (View, Next, Drag, Copy, Play)
 *   icon      → a small square with + / − (the expandable work rows)
 *   hide      → fades out (fields, embeds, the work-list previews)
 * No stretch, squash or ripple: the motion stays quiet so the hand leads.
 */
const ICONS = {
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
};
const DOT = 14;
const SPEED = 0.2;
const TRAIL = 0.16; // follow lag in seconds
const HIDE = "input, textarea, select, iframe, [data-cursor-hide]";
const ROW = ".lwa-project__toggle";
const CARD = ".cs-next__card, [data-cursor-solid]";
// Every button the square steps aside for (it would sit on top of the button's own orange hover).
const CONTROL =
  ".ll-button, .ll-nav-toggle, .ll-sound-wave, .ll-footer__back-to-top, .ll-hero-showreel__close, .ll-deck__menu-toggle, .ll-deck__close, .ll-footer__social-links a, .lwa-filter button, .cookie-consent__button, .cookie-privacy-page__settings, .ll-service-product__cta, .ll-service-shop__arrow, .ll-world-clock__format button, [data-cursor-wrap]";
const HIGHLIGHT = "a, button, [role='button'], label, summary";
const LABEL_WORDS = /^(view|drag|copy|copied|spin|play|pause|open|close|read|scroll|next|visit)$/i;
const SOLID_WORDS = /^(view|next|visit)$/i;
const STATES = ["is-highlight", "is-label", "is-drag", "is-solid", "is-icon", "is-hidden", "is-loading"];

type Mode = "" | "hide" | "highlight" | "label" | "icon";

let flashLabel: ((label: string) => void) | null = null;

/** Briefly shows a word on the cursor (e.g. "Copied"). */
export function flashCursor(label: string): void {
  flashLabel?.(label);
}

export default function Cursor() {
  useMotion((scope) => {
    if (!finePointer() || reducedMotion() || window.innerWidth < 720) return;
    const root = document.documentElement;

    const element = document.createElement("div");
    element.className = "mk-cursor is-out";
    element.setAttribute("aria-hidden", "true");
    element.innerHTML =
      '<span class="mk-cursor__pos"><span class="mk-cursor__ball"><span class="mk-cursor__text"></span><span class="mk-cursor__icon"></span></span></span>';
    document.body.appendChild(element);
    root.classList.add("mk-has-cursor");
    scope.add(() => {
      element.remove();
      root.classList.remove("mk-has-cursor");
    });

    const position = element.querySelector<HTMLElement>(".mk-cursor__pos")!;
    const ball = element.querySelector<HTMLElement>(".mk-cursor__ball")!;
    const text = element.querySelector<HTMLElement>(".mk-cursor__text")!;
    const icon = element.querySelector<HTMLElement>(".mk-cursor__icon")!;
    const still = reducedMotion();

    let mode: Mode = "";
    let flashing = false;
    const mouse = { x: -1, y: -1 };
    const pos = { x: -1, y: -1 };
    const setX = gsap.quickSetter(position, "x", "px");
    const setY = gsap.quickSetter(position, "y", "px");
    gsap.set(ball, { width: DOT, height: DOT, xPercent: -50, yPercent: -50 });

    const morph = (props: gsap.TweenVars, duration?: number) =>
      gsap.to(ball, { duration: still ? 0.01 : duration || SPEED, ease: "power1.out", overwrite: "auto", ...props });

    const follow = (_time: number, deltaMs: number) => {
      if (mouse.x < 0) return;
      if (pos.x < 0 || still) {
        pos.x = mouse.x;
        pos.y = mouse.y;
      }
      const k = 1 - Math.exp(-Math.min(deltaMs, 64) / 1000 / TRAIL);
      pos.x += (mouse.x - pos.x) * k;
      pos.y += (mouse.y - pos.y) * k;
      setX(pos.x);
      setY(pos.y);
    };
    gsap.ticker.add(follow);
    scope.add(() => gsap.ticker.remove(follow));

    const labelWidth = () => {
      const word = text.textContent ?? "";
      if (/^drag$/i.test(word)) return Math.ceil(text.scrollWidth) + 76;
      if (SOLID_WORDS.test(word)) return Math.ceil(text.scrollWidth) + 62;
      return Math.ceil(text.scrollWidth) + 40;
    };
    const popIn = (target: Element) => gsap.fromTo(target, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: SPEED, overwrite: true });

    const setMode = (next: Mode) => {
      if (flashing) return;
      if (next === mode && next !== "label") return;
      element.classList.remove(...STATES);
      mode = next;
      gsap.to(ball, { opacity: 1, duration: SPEED, overwrite: false });
      if (next === "hide") {
        element.classList.add("is-hidden");
        morph({ width: 6, height: 6, borderRadius: "2px", opacity: 0 });
      } else if (next === "highlight") {
        element.classList.add("is-highlight");
        morph({ width: 80, height: 80, borderRadius: "2px" });
      } else if (next === "label") {
        const word = text.textContent ?? "";
        const solid = SOLID_WORDS.test(word);
        element.classList.add(/^drag$/i.test(word) ? "is-drag" : solid ? "is-solid" : "is-label");
        morph({ width: labelWidth(), height: solid ? 46 : 42, borderRadius: "21px" });
        popIn(text);
        if (solid) popIn(icon);
      } else if (next === "icon") {
        element.classList.add("is-icon");
        morph({ width: 40, height: 40, borderRadius: "2px" });
        popIn(icon);
      } else {
        morph({ width: DOT, height: DOT, borderRadius: "2px" });
      }
    };

    const classify = (node: EventTarget | null): [Mode, "plus" | "minus" | ""] => {
      if (!(node instanceof Element)) return ["", ""];
      if (node.closest(HIDE)) return ["hide", ""];
      const row = node.closest(ROW);
      if (row) {
        const open = row.getAttribute("aria-expanded") === "true";
        icon.innerHTML = open ? ICONS.minus : ICONS.plus;
        return ["icon", open ? "minus" : "plus"];
      }
      const card = node.closest(CARD);
      if (card) {
        text.textContent = card.getAttribute("data-cursor-solid") || (card.matches(".cs-next__card") ? "Next" : "View");
        icon.innerHTML = ICONS.arrow;
        return ["label", ""];
      }
      const tagged = node.closest("[data-cursor]");
      if (tagged && LABEL_WORDS.test(tagged.getAttribute("data-cursor") ?? "")) {
        text.textContent = tagged.getAttribute("data-cursor");
        return ["label", ""];
      }
      if (node.closest("[data-ll-hero-open]")) {
        text.textContent = "Play";
        return ["label", ""];
      }
      if (node.closest(CONTROL)) return ["hide", ""];
      if (node.closest(HIGHLIGHT)) return ["highlight", ""];
      return ["", ""];
    };

    let iconShown = "";
    const update = (node: EventTarget | null) => {
      const [next, glyph] = classify(node);
      if (next === "icon" && mode === "icon") {
        if (glyph !== iconShown) {
          iconShown = glyph;
          gsap.fromTo(icon, { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: SPEED, overwrite: true });
        }
        return;
      }
      iconShown = next === "icon" ? glyph : "";
      if (next === "label" && mode === "label") {
        const word = text.textContent ?? "";
        const solid = SOLID_WORDS.test(word);
        element.classList.toggle("is-solid", solid && !/^drag$/i.test(word));
        element.classList.toggle("is-label", !solid && !/^drag$/i.test(word));
        morph({ width: labelWidth(), height: solid ? 46 : 42 });
        return;
      }
      setMode(next);
    };
    const underPointer = () => (mouse.x >= 0 ? document.elementFromPoint(mouse.x, mouse.y) : null);

    scope.on(
      window,
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        element.classList.remove("is-out");
        mouse.x = event.clientX;
        mouse.y = event.clientY;
      },
      { passive: true },
    );
    scope.on(document, "pointerover", (event) => update(event.target));

    // Re-check what is under the pointer once scrolling settles (not every frame: elementFromPoint forces layout).
    let probeTimer = 0;
    scope.on(
      window,
      "scroll",
      () => {
        if (mouse.x < 0) return;
        clearTimeout(probeTimer);
        probeTimer = window.setTimeout(() => update(underPointer()), 90);
      },
      { passive: true },
    );
    scope.add(() => clearTimeout(probeTimer));
    scope.on(document, "pointerup", (event) => {
      // Rows flip between + and − once their click has toggled them.
      if (mode === "icon") scope.timeout(() => update(document.elementFromPoint(event.clientX, event.clientY)), 30);
    });
    scope.on(root, "pointerleave", () => element.classList.add("is-out"));
    scope.on(window, "blur", () => element.classList.add("is-out"));

    flashLabel = (label) => {
      text.textContent = label;
      mode = "";
      setMode("label");
      flashing = true;
      scope.timeout(() => {
        flashing = false;
        mode = "";
        update(underPointer());
      }, 1100);
    };
    scope.add(() => (flashLabel = null));
  });

  return null;
}
