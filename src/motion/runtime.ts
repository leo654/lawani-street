/**
 * The site's shared motion state: reduced-motion preference, a per-frame scheduler, smooth
 * scrolling (Lenis, when it is running) and where the page intro stands.
 */
import type Lenis from "lenis";

type Listener = () => void;

const state = {
  lenis: null as Lenis | null,
  /** The motion kit has finished setting up the current page. */
  booted: false,
  /** The motion kit is running (false with reduced motion). */
  active: false,
  /** This page was reached through the page transition and its curtain is lifting. */
  arriving: false,
  /** The arrival curtain has started to lift. */
  revealed: false,
  /** The arrival curtain has gone. */
  cleared: false,
};

export const motionState = state;

export function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function finePointer(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

/* One requestAnimationFrame for all scroll/resize work: the latest job per key runs once a frame. */
const scheduled = new Map<string, Listener>();
let frameId = 0;
function flushFrame() {
  frameId = 0;
  const jobs = [...scheduled.values()];
  scheduled.clear();
  jobs.forEach((job) => job());
}
export function scheduleFrame(key: string, job: Listener): void {
  scheduled.set(key, job);
  if (!frameId) frameId = window.requestAnimationFrame(flushFrame);
}

/** Calls `onEnter` once for each element as it scrolls into view. Returns a disconnect function. */
export function observeOnce(
  elements: Iterable<Element>,
  onEnter: (element: Element, entry?: IntersectionObserverEntry) => void,
  options: IntersectionObserverInit = { threshold: 0.08, rootMargin: "0px 0px -8% 0px" },
): () => void {
  const nodes = [...elements].filter(Boolean);
  if (!nodes.length) return () => {};
  if (reducedMotion() || !("IntersectionObserver" in window)) {
    nodes.forEach((node) => onEnter(node));
    return () => {};
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      onEnter(entry.target, entry);
      observer.unobserve(entry.target);
    });
  }, options);
  nodes.forEach((node) => observer.observe(node));
  return () => observer.disconnect();
}

type ScrollOptions = { offset?: number; immediate?: boolean; duration?: number; easing?: (t: number) => number; lock?: boolean; force?: boolean; onComplete?: () => void; behavior?: ScrollBehavior };

/** Scrolls to an element, a selector, a position or "top"/"bottom", smoothly unless motion is reduced. */
export function scrollTo(target: HTMLElement | string | number, options: ScrollOptions = {}): void {
  if (state.lenis) {
    const { behavior: _behavior, ...lenisOptions } = options;
    void _behavior;
    state.lenis.scrollTo(target, lenisOptions);
    return;
  }
  const offset = Number(options.offset) || 0;
  let top: number | null = typeof target === "number" ? target : null;
  let element: Element | null = typeof target === "object" ? target : null;
  if (typeof target === "string") {
    if (["top", "start", "#"].includes(target)) top = 0;
    else if (["bottom", "end"].includes(target)) top = document.documentElement.scrollHeight - window.innerHeight;
    else {
      try {
        element = document.querySelector(target);
      } catch {
        element = null;
      }
    }
  }
  if (top === null && element) top = element.getBoundingClientRect().top + window.scrollY;
  if (top === null || !Number.isFinite(top)) return;
  window.scrollTo({
    top: Math.max(0, top + offset),
    behavior: reducedMotion() || options.immediate ? "auto" : options.behavior || "smooth",
  });
}

/* Page navigation with the site's transition; set by the page transition component. */
let navigator: ((href: string) => void) | null = null;
export function setNavigator(next: ((href: string) => void) | null): void {
  navigator = next;
}
export function navigateTo(href: string): void {
  if (navigator) navigator(href);
  else window.location.assign(href);
}
