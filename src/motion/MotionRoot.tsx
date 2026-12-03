"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import CookieConsent from "@/components/site/CookieConsent";
import SoundEffects from "@/components/site/SoundEffects";
import { StageHost } from "@/three/lazy";
import Cursor from "./Cursor";
import { setupCaseStudy } from "./features/caseStudy";
import { setupSiteChrome } from "./features/chrome";
import { setupContactForm } from "./features/contact";
import { setupDeck } from "./features/deck";
import { setupFooters } from "./features/footer";
import { setupHome } from "./features/home";
import { setupJustifiedCopy } from "./features/typography";
import { setupWork } from "./features/work";
import { gsap } from "./gsap";
import { bootMotionKit } from "./kit";
import PageTransition from "./PageTransition";
import ResumeOverlay from "./ResumeOverlay";
import { reducedMotion } from "./runtime";
import SmoothScroll from "./SmoothScroll";
import { pageChange } from "./navigation";
import { type MotionScope, useMotion } from "./useMotion";

/** The privacy page's content settles in, block by block. */
function fadeInPrivacy() {
  if (reducedMotion()) return;
  const content = document.querySelector("main[data-page~='cookie-privacy-page'] .cookie-privacy-page__content");
  if (!content?.children.length) return;
  gsap.from(content.children, { autoAlpha: 0, y: 16, duration: 0.76, stagger: 0.07, ease: "power3.out", clearProps: "opacity,visibility,transform" });
}

/**
 * Everything that moves on the page in view, in order: the motion kit first (intros, reveals, split
 * text), then the parts that build on it. Each part finds its own markup and does nothing without it.
 * All of it is torn down when the page is left: under the closed curtain, before the router swaps
 * the page, and set up again for the page that replaces it.
 */
function PageMotion({ deck }: { deck: boolean }) {
  const pathname = usePathname();
  const leavingFrom = useSyncExternalStore(pageChange.subscribe, () => pageChange.leavingFrom, () => null);
  const live = leavingFrom !== pathname;
  useMotion(
    (scope) => {
      if (!live) return;
      setupPage(scope, deck);
    },
    [pathname, live, deck],
  );
  return null;
}

/** Sets up the motion of the page in view, in order. */
function setupPage(scope: MotionScope, deck: boolean) {
  document.documentElement.classList.replace("no-js", "js");
  // Collapsed work rows keep their detail out of the tab order.
  document.querySelectorAll<HTMLElement>('[data-work-detail][aria-hidden="true"]').forEach((detail) => (detail.inert = true));
  const kit = bootMotionKit(scope);
  setupJustifiedCopy(scope);
  if (deck) {
    setupDeck(scope);
    return;
  }
  setupCaseStudy(scope);
  setupSiteChrome(scope, kit.revealBlocks);
  fadeInPrivacy();
  setupHome(scope);
  setupFooters(scope);
  setupWork(scope);
  setupContactForm(scope);
}

/**
 * The site's motion layer: smooth scrolling, the page curtain, the cursor, the résumé overlay and
 * the per-page motion. `deck` is the résumé page itself, which scrolls natively and has no intro.
 */
export default function MotionRoot({ deck = false }: { deck?: boolean }) {
  return (
    <>
      {!deck && <SmoothScroll />}
      <PageTransition deck={deck} />
      <Cursor />
      {!deck && <ResumeOverlay />}
      <PageMotion deck={deck} />
      {!deck && <StageHost />}
      <CookieConsent />
      <SoundEffects />
    </>
  );
}
