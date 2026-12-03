"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { useEffect, useSyncExternalStore } from "react";
import { gsap, ScrollTrigger } from "./gsap";
import { motionState, scrollTo } from "./runtime";

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useReducedMotion = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED).matches, () => true);

/** Scrolling stays put while the menu, the showreel, the résumé overlay or a page change has the screen. */
function locked(): boolean {
  const { body, documentElement: html } = document;
  return (
    body.classList.contains("ll-menu-open") ||
    body.classList.contains("ll-showreel-open") ||
    body.classList.contains("ll-pitch-overlay-open") ||
    html.classList.contains("ll-page-leaving") ||
    body.style.overflow === "hidden" ||
    html.style.overflow === "hidden"
  );
}

/** Ties the root Lenis instance to GSAP's ticker, ScrollTrigger and the site's scroll locks. */
function LenisBridge() {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;
    motionState.lenis = lenis;

    const offScroll = lenis.on("scroll", () => ScrollTrigger.update());
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const sync = () => (locked() || document.hidden ? lenis.stop() : lenis.start());
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ["class", "style"] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    sync();

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        lenis.resize();
        lenis.scrollTo(window.scrollY, { immediate: true, force: true });
      }
      sync();
    };
    const onPageHide = () => lenis.stop();
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", sync);

    return () => {
      offScroll();
      observer.disconnect();
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", sync);
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      if (motionState.lenis === lenis) motionState.lenis = null;
    };
  }, [lenis]);

  return null;
}

function SmoothScroller() {
  return (
    <ReactLenis
      root
      options={{
        autoRaf: false,
        allowNestedScroll: true,
        anchors: false,
        // Follows the wheel with a frame-rate-independent damp. A fixed-duration ease felt glitchy on
        // trackpads: every event restarts the ease.
        lerp: 0.1,
        smoothWheel: true,
        wheelMultiplier: 1,
      }}
    >
      <LenisBridge />
    </ReactLenis>
  );
}

/** In-page anchor links (#about…) glide to their target, with or without smooth scrolling. */
function useAnchorScrolling() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
      const hash = link?.getAttribute("href");
      if (!link || !hash || hash === "#") return;
      let target: Element | null = null;
      try {
        target = document.querySelector(hash);
      } catch {
        return;
      }
      if (!(target instanceof HTMLElement)) return;
      event.preventDefault();
      scrollTo(target);
      history.pushState(history.state, "", hash);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
}

/**
 * Smooth scrolling for the site's pages (Lenis, driven by GSAP's ticker so ScrollTrigger stays in
 * step), switched off when the visitor prefers reduced motion.
 */
export default function SmoothScroll() {
  const reduced = useReducedMotion();
  useAnchorScrolling();
  return reduced ? null : <SmoothScroller />;
}
