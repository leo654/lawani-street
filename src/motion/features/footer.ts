/** Footers: the home footer's scrubbed marquee parallax, and the wordmark's parallax and pointer light. */
import { all, pageIs } from "../dom";
import { gsap } from "../gsap";
import { finePointer, reducedMotion } from "../runtime";
import type { Scope } from "../scope";

/** Scroll progress through the home footer (read by the footer's WebGL field). */
export const footerProgress = { value: 0 };

function initFooterParallax() {
  const footer = document.querySelector<HTMLElement>(".ll-footer");
  const marquee = footer?.querySelector<HTMLElement>(".ll-footer__marquee");
  if (!footer || !marquee || reducedMotion()) return;
  const copy = all(".ll-footer__studio, .ll-footer__project-cta, .ll-footer__year", footer);
  const travel = () => Math.min(Math.round(marquee.clientHeight * 0.18), 170);
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: footer,
      start: "top bottom",
      end: "bottom top",
      scrub: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        footerProgress.value = self.progress;
        (window as Window & { __lawaniFooterScrollProgress?: number }).__lawaniFooterScrollProgress = self.progress;
      },
    },
  });
  timeline.fromTo(marquee, { "--ll-footer-parallax-y": () => `${travel()}px` }, { "--ll-footer-parallax-y": () => `${-travel()}px`, ease: "none", duration: 1 }, 0);
  if (copy.length) {
    gsap.set(copy, { autoAlpha: 0, y: 28 });
    timeline.to(copy, { autoAlpha: 1, y: 0, duration: 0.22, stagger: 0.07, ease: "quint.out" }, 0.06);
  }
}

/*
 * The footer wordmark: a gentle parallax while a footer is on screen, and on fine pointers a light
 * that follows the pointer across the letters (nonstop-footer.css draws both).
 */
function initWordmark(scope: Scope) {
  const footers = all(".ll-footer, .cs-footer:not(.cs-footer--talk), .lwa-footer");
  if (!footers.length) return;
  const canRelight = finePointer() && !reducedMotion();
  let parallaxFrame = 0;

  const updateParallax = () => {
    parallaxFrame = 0;
    const viewportHeight = Math.max(1, innerHeight);
    const maxTravel = Math.min(viewportHeight * 0.095, 110);
    footers.forEach((footer) => {
      const rect = footer.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (viewportHeight - rect.top) / Math.max(1, viewportHeight + rect.height)));
      footer.style.setProperty("--footer-parallax-y", `${(-progress * maxTravel).toFixed(1)}px`);
    });
  };
  // Only measure while a footer is on screen (is-mark-fixed), so normal scrolling does no layout reads here.
  const scheduleParallax = () => {
    if (!canRelight || parallaxFrame) return;
    if (!footers.some((footer) => footer.classList.contains("is-mark-fixed"))) return;
    parallaxFrame = requestAnimationFrame(updateParallax);
  };
  scope.add(() => cancelAnimationFrame(parallaxFrame));

  const observer = scope.observer(
    new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => entry.target.classList.toggle("is-mark-fixed", entry.isIntersecting));
        scheduleParallax();
      },
      { threshold: 0 },
    ),
  );

  if (canRelight) {
    // Pull the bevel and glow shadows back while the page moves; they return once scrolling has been
    // still for a moment. The flag sits on the footers on screen, not <html>, to avoid restyling the page.
    let settleTimer = 0;
    let marked: HTMLElement[] = [];
    scope.add(() => clearTimeout(settleTimer));
    scope.on(
      window,
      "scroll",
      () => {
        if (!marked.length) {
          marked = footers.filter((footer) => footer.classList.contains("is-mark-fixed"));
          if (!marked.length) return;
          marked.forEach((footer) => footer.classList.add("is-footer-scrolling"));
        }
        clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
          marked.forEach((footer) => footer.classList.remove("is-footer-scrolling"));
          marked = [];
        }, 150);
      },
      { passive: true },
    );
    scope.on(window, "scroll", scheduleParallax, { passive: true });
    scope.on(window, "resize", scheduleParallax, { passive: true });
    scheduleParallax();
  }

  footers.forEach((footer) => {
    observer.observe(footer);
    scope.add(() => {
      footer.classList.remove("is-mark-fixed", "is-footer-scrolling");
      footer.style.removeProperty("--footer-parallax-y");
    });
    if (!canRelight) return;
    let frame = 0;
    let pointer: PointerEvent | null = null;
    const updateLight = () => {
      frame = 0;
      if (!pointer) return;
      const markStyle = getComputedStyle(footer, "::before");
      const lineHeight = parseFloat(markStyle.lineHeight) || parseFloat(markStyle.fontSize) * 0.72;
      const markTop = innerHeight - 96 - lineHeight;
      const x = Math.max(0, Math.min(1, pointer.clientX / Math.max(1, innerWidth)));
      const y = Math.max(0, Math.min(1, (pointer.clientY - markTop) / Math.max(1, lineHeight)));
      const lightX = Math.max(-1, Math.min(1, (pointer.clientX - innerWidth / 2) / Math.max(1, innerWidth / 2)));
      const lightY = Math.max(-1, Math.min(1, (pointer.clientY - (markTop + lineHeight / 2)) / Math.max(1, lineHeight / 2)));
      footer.style.setProperty("--footer-light-x", `${x * 100}%`);
      footer.style.setProperty("--footer-light-y", `${y * 100}%`);
      footer.style.setProperty("--footer-bevel-x", `${(-lightX * 1.1).toFixed(2)}px`);
      footer.style.setProperty("--footer-bevel-y", `${(-lightY * 1.1).toFixed(2)}px`);
    };
    const clearLight = () => {
      pointer = null;
      cancelAnimationFrame(frame);
      frame = 0;
      ["--footer-light-x", "--footer-light-y", "--footer-bevel-x", "--footer-bevel-y"].forEach((name) => footer.style.removeProperty(name));
    };
    scope.on(
      footer,
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        pointer = event;
        if (!frame) frame = requestAnimationFrame(updateLight);
      },
      { passive: true },
    );
    scope.on(footer, "pointerleave", clearLight, { passive: true });
    scope.add(clearLight);
  });
}

export function setupFooters(scope: Scope): void {
  const sharedFooterPage = pageIs("ll-site-footer-page");
  if (sharedFooterPage) initFooterParallax();
  if (pageIs("home-index") || pageIs("work-index") || pageIs("case-study") || pageIs("ll-contact-page") || sharedFooterPage) initWordmark(scope);
}
