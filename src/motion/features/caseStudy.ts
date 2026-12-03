/** Case studies: progress bar, films, reveals, gallery layout, tile wipes, the next-project card, and two page extras. */
import { addClass, all, pageIs } from "../dom";
import { gsap, ScrollTrigger } from "../gsap";
import { reducedMotion, scheduleFrame } from "../runtime";
import type { Scope } from "../scope";

function initScrollEffects(scope: Scope) {
  const progress = document.querySelector<HTMLElement>("[data-cs-scroll-progress]");
  const hero = document.querySelector<HTMLElement>(".cs-hero");
  if (!progress && !hero) return;
  const update = () => {
    const maximum = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    if (progress) progress.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / maximum)).toFixed(4)})`;
    if (hero) hero.style.setProperty("--cs-hero-progress", Math.min(1, Math.max(0, scrollY / Math.max(1, hero.offsetHeight))).toFixed(4));
  };
  const request = () => scheduleFrame("case-study", update);
  update();
  scope.on(window, "scroll", request, { passive: true });
  scope.on(window, "resize", request, { passive: true });
}

function initVideoPlayback(scope: Scope) {
  const videos = all<HTMLVideoElement>(".cs-story__media video, video[data-lazy-video]");
  if (!videos.length) return;
  const playWhenVisible = (video: HTMLVideoElement) => {
    if (document.hidden || document.body.classList.contains("ll-pitch-overlay-open")) return;
    if (!video.dataset.lazyLoaded) {
      video.dataset.lazyLoaded = "true";
      video.load();
    }
    video.play().catch((error: Error) => {
      if (error.name === "AbortError") return;
      console.warn("Case study video could not be played:", error);
      const poster = video.getAttribute("poster");
      if (poster && !video.dataset.fallbackShown) {
        video.dataset.fallbackShown = "true";
        video.style.display = "none";
        const still = document.createElement("img");
        still.src = poster;
        still.alt = "Case study image";
        still.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;";
        video.parentNode?.insertBefore(still, video);
      }
    });
  };
  const observer = scope.observer(
    new IntersectionObserver(
      (entries) => entries.forEach((entry) => (entry.isIntersecting ? playWhenVisible(entry.target as HTMLVideoElement) : (entry.target as HTMLVideoElement).pause())),
      { threshold: 0.08, rootMargin: "600px 0px" },
    ),
  );
  videos.forEach((video) => observer.observe(video));
  scope.on(document, "visibilitychange", () =>
    videos.forEach((video) => {
      if (document.hidden) return video.pause();
      const bounds = video.getBoundingClientRect();
      if (bounds.bottom > 0 && bounds.top < innerHeight) playWhenVisible(video);
    }),
  );
}

function initCaseReveals(scope: Scope) {
  const storyCopy = document.querySelector(".cs-story__copy");
  storyCopy?.classList.remove("ll-reveal");
  const targets = all("body:has(main[data-page~='case-study']) .ll-reveal:not(.cs-story__media)").filter((target) => !target.closest(".cs-related, .cs-footer") && target !== storyCopy);
  if (!targets.length) return;
  const body = document.body;
  if (!reducedMotion()) {
    addClass(scope, body, "cs-reveals-ready", "cs-reveals-gsap");
    targets.forEach((target) => {
      gsap
        .timeline({ scrollTrigger: { trigger: target, start: "top 90%", once: true }, onComplete: () => target.classList.add("is-visible") })
        .fromTo(
          target,
          { autoAlpha: 0, y: 14 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.68,
            delay: (parseFloat(getComputedStyle(target).getPropertyValue("--ll-reveal-delay")) || 0) / 1000,
            ease: "expo.out",
            overwrite: "auto",
          },
          0,
        );
    });
    ScrollTrigger.refresh();
    return;
  }
  targets.forEach((target) => target.classList.add("is-visible"));
}

/** Wide pairs alternate between an even split and a featured one. */
function initGalleryLayout(scope: Scope) {
  if (pageIs("case-study--kicksjoint")) return;
  let widePairs = 0;
  all(".cs-gallery__row--pair").forEach((row) => {
    const images = all<HTMLElement>(":scope > figure", row).map((figure) => figure.querySelector("img"));
    if (images.length !== 2 || images.some((image) => !image)) return;
    const wide = images.every((image) => {
      const width = image!.naturalWidth || Number(image!.getAttribute("width"));
      const height = image!.naturalHeight || Number(image!.getAttribute("height"));
      return width > 0 && height > 0 && width / height >= 1.35;
    });
    if (!wide) return;
    if (widePairs % 2 === 1) addClass(scope, row, "cs-gallery__row--feature-pair");
    widePairs += 1;
  });
}

/** Tiles fade and sharpen in as each image arrives, instead of popping in. */
function initMediaLoad(scope: Scope) {
  all<HTMLImageElement>(".cs-split__media img").forEach((image) => {
    if (image.complete && image.naturalWidth > 0) return;
    image.classList.add("cs-media", "cs-media-pending");
    const done = () => scope.frame(() => image.classList.remove("cs-media-pending"));
    scope.on(image, "load", done, { once: true });
    scope.on(image, "error", done, { once: true });
  });
}

/*
 * Tiles wipe in as they scroll into view: a cover in the page colour drops off each picture, top edge
 * first (case-study-polish.css). Tiles already on screen wait for the page intro so they play in view;
 * nothing stays covered if that signal never comes. With reduced motion tiles are simply shown.
 */
function initTileReveals(scope: Scope) {
  if (reducedMotion()) return;
  const tiles = all(".cs-gallery figure, .cs-next-panel__media");
  if (!tiles.length) return;
  const observer = scope.observer(
    new IntersectionObserver(
      (entries) =>
        entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
          .forEach((entry, index) => {
            observer.unobserve(entry.target);
            (entry.target as HTMLElement).style.setProperty("--cs-tile-delay", `${Math.min(index, 4) * 90}ms`);
            entry.target.classList.add("is-in");
          }),
      { rootMargin: "0px 0px -4% 0px" },
    ),
  );
  tiles.forEach((tile) => addClass(scope, tile, "cs-tile"));
  addClass(scope, document.body, "cs-tiles-ready");
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    tiles.forEach((tile) => observer.observe(tile));
  };
  if (document.documentElement.classList.contains("mk-intro-pending")) {
    scope.on(window, "mk:intro", start, { once: true });
    scope.timeout(start, 6000);
  } else start();
}

/** While the end card is on screen, the panel's own next-project row steps back, so the link never shows twice. */
function initNextNear(scope: Scope) {
  const panel = document.querySelector(".cs-next-panel");
  if (!panel) return;
  scope
    .observer(new IntersectionObserver((entries) => entries.forEach((entry) => document.body.classList.toggle("cs-next-near", entry.isIntersecting)), { rootMargin: "0px 0px -15% 0px" }))
    .observe(panel);
  scope.add(() => document.body.classList.remove("cs-next-near"));
}

/** The next project is fetched once its end card is within a screen or so, so the curtain only covers the move. */
function initNextPrefetch(scope: Scope) {
  const link = document.querySelector<HTMLAnchorElement>(".cs-next-panel__link[href]");
  if (!link) return;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType || ""))) return;
  const observer = scope.observer(
    new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const hint = document.createElement("link");
        hint.rel = "prefetch";
        hint.as = "document";
        hint.href = link.href;
        document.head.appendChild(hint);
      },
      { rootMargin: "0px 0px 100% 0px" },
    ),
  );
  observer.observe(link);
}

/** Kicksjoint: its embedded icon and logo animations report their height and colour mode. */
function initKicksjointFrames(scope: Scope) {
  if (!pageIs("case-study--kicksjoint")) return;
  scope.on(window, "message", (event: MessageEvent) => {
    const icons = document.querySelector<HTMLIFrameElement>(".cs-gallery__media--animated-icons iframe");
    const logo = document.querySelector<HTMLIFrameElement>(".cs-gallery__row--logo-animation iframe");
    const message = event.data as { type?: string; height?: unknown; inverted?: unknown } | null;
    if (icons && event.source === icons.contentWindow) {
      if (message?.type === "kicksjoint-icons-height") {
        const height = Number(message.height);
        if (Number.isFinite(height) && height >= 200 && height <= 5000) icons.style.height = `${height}px`;
      } else if (message?.type === "kicksjoint-icons-invert" && typeof message.inverted === "boolean") {
        icons.parentElement?.toggleAttribute("data-inverted", message.inverted);
      }
      return;
    }
    if (logo && event.source === logo.contentWindow && message?.type === "kicksjoint-logo-invert" && typeof message.inverted === "boolean") {
      logo.parentElement?.toggleAttribute("data-inverted", message.inverted);
    }
  });
}

/** TYOL: the logo paints itself when it first comes into view, and again on click. */
function initTyolLogo(scope: Scope) {
  if (!pageIs("case-study--tyol")) return;
  const stage = document.querySelector<HTMLButtonElement>(".tyol-logo-stage");
  if (!stage) return;
  if (reducedMotion()) {
    stage.disabled = true;
    stage.setAttribute("aria-label", "TYOL logo animation disabled by reduced motion preference");
    return;
  }
  let restartTimer = 0;
  scope.add(() => clearTimeout(restartTimer));
  const play = () => {
    clearTimeout(restartTimer);
    stage.classList.remove("is-playing");
    stage.classList.add("is-armed");
    void stage.offsetWidth;
    stage.classList.add("is-playing");
  };
  const logo = stage.querySelector<HTMLElement>(".logo");
  if (logo) {
    scope.on(logo, "animationend", (event) => {
      if (event.animationName === "tyol-paint") restartTimer = window.setTimeout(play, 1200);
    });
  }
  scope.on(stage, "click", play);
  const observer = scope.observer(
    new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        play();
        observer.disconnect();
      },
      { threshold: 0.5 },
    ),
  );
  observer.observe(stage);
}

export function setupCaseStudy(scope: Scope): void {
  if (!pageIs("case-study")) return;
  addClass(scope, document.body, "cs-motion-ready", "cs-intro-complete");
  initScrollEffects(scope);
  initMediaLoad(scope);
  initGalleryLayout(scope);
  initVideoPlayback(scope);
  initCaseReveals(scope);
  initTileReveals(scope);
  initNextNear(scope);
  initNextPrefetch(scope);
  initKicksjointFrames(scope);
  initTyolLogo(scope);
}
