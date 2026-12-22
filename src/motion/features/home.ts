/** Home page: hero film, service links, skill rows and the About films. */
import { SCROLL } from "../constants";
import { all, pageIs } from "../dom";
import { gsap, ScrollTrigger } from "../gsap";
import { reducedMotion, scheduleFrame } from "../runtime";
import type { Scope } from "../scope";
import { setupCaseReel } from "./caseReel";

/** Runs `retry` once, on the first real user gesture (used when autoplay is refused). */
function retryOnFirstGesture(scope: Scope, retry: () => void) {
  const events = ["pointerdown", "keydown", "touchend"] as const;
  const options = { capture: true, passive: true } as const;
  const fire = () => {
    events.forEach((name) => document.removeEventListener(name, fire, options));
    retry();
  };
  events.forEach((name) => document.addEventListener(name, fire, options));
  scope.add(() => events.forEach((name) => document.removeEventListener(name, fire, options)));
}

function initServiceLinkState(scope: Scope) {
  const nav = document.querySelector(".ll-service-links");
  if (!nav) return;
  const links = all<HTMLAnchorElement>('a[href^="#service-"]', nav);
  const sections = links.map((link) => document.querySelector(link.getAttribute("href")!)).filter((section): section is Element => Boolean(section));
  if (!links.length || !sections.length) return;
  const activate = (id: string) =>
    links.forEach((link) => {
      const active = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  links.forEach((link) => scope.on(link, "click", () => activate(link.getAttribute("href")!.slice(1))));
  const observer = scope.observer(
    new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length) activate(visible[0].target.id);
      },
      { threshold: [...SCROLL.SERVICE_LINK_THRESHOLD], rootMargin: SCROLL.SERVICE_LINK_ROOT_MARGIN },
    ),
  );
  sections.forEach((section) => observer.observe(section));
}

function initSkillRowSelection(scope: Scope) {
  const rows = all("[data-skill-row]");
  rows.forEach((row) =>
    scope.on(row, "click", () => {
      const wasSelected = row.getAttribute("aria-pressed") === "true";
      rows.forEach((item) => item.setAttribute("aria-pressed", "false"));
      if (!wasSelected) row.setAttribute("aria-pressed", "true");
    }),
  );
}

/*
 * Looping films in the About section. They load only when about to scroll into view: starting them
 * with the page competed with the scripts for connection slots.
 */
function initAboutVideos(scope: Scope) {
  const videos = all<HTMLVideoElement>("video[data-lazy-autoplay]");
  if (!videos.length) return;
  let gestureArmed = false;
  const start = (video: HTMLVideoElement) => {
    video.muted = true;
    if (video.preload !== "auto") video.preload = "auto";
    video.play()?.catch((error: Error) => {
      if (error?.name !== "NotAllowedError" || gestureArmed) return;
      // Autoplay refused (Firefox "Block Audio and Video", iOS Low Power Mode): the poster stays and
      // the films start on the first click, key press or touch.
      gestureArmed = true;
      retryOnFirstGesture(scope, () => {
        gestureArmed = false;
        videos.forEach((item) => item.dataset.inView === "true" && start(item));
      });
    });
  };
  const observer = scope.observer(
    new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;
          video.dataset.inView = entry.isIntersecting ? "true" : "false";
          if (entry.isIntersecting) start(video);
          else video.pause();
        }),
      { rootMargin: "400px 0px" },
    ),
  );
  videos.forEach((video) => observer.observe(video));
}

function initManifestoReveal(scope: Scope) {
  if (reducedMotion()) return;
  const visual = document.querySelector<HTMLElement>(".ll-manifesto__visual");
  const panels = all<HTMLElement>("[data-manifesto-reveal]", visual ?? document);
  if (!visual || panels.length < 2) return;

  panels.forEach((panel, index) => {
    gsap.set(panel, { autoAlpha: 0, y: 22 });
    const reveal = gsap.to(panel, { autoAlpha: 1, y: 0, duration: 0.58, ease: "power3.out", paused: true });
    const trigger = ScrollTrigger.create({
      trigger: panel,
      start: `top ${index === 0 ? "84%" : "66%"}`,
      once: true,
      onEnter: () => reveal.play(0),
    });
    scope.add(() => {
      trigger.kill();
      reveal.kill();
      gsap.set(panel, { clearProps: "opacity,visibility,transform" });
    });
  });
}

function initHomeHero(scope: Scope) {
  const hero = document.querySelector<HTMLElement>("[data-ll-home-hero]");
  if (!hero) return;
  const video = hero.querySelector<HTMLVideoElement>("[data-ll-hero-video]");
  const videoToggle = hero.querySelector<HTMLElement>("[data-ll-hero-video-toggle]");
  const reduced = reducedMotion();
  let heroVisible = true;
  const markReady = () => hero.classList.add("is-video-ready");

  if (video) {
    scope.on(video, "loadeddata", markReady);
    scope.on(video, "playing", markReady);
    if (video.readyState >= 2) markReady();
    else {
      // The poster is already a valid hero image: switch the text to its on-image colours as soon as
      // that image is available, not only once the film is.
      const posterUrl = video.getAttribute("poster");
      if (posterUrl) {
        const probe = new Image();
        probe.onload = markReady;
        probe.src = posterUrl;
      } else markReady();
    }
  }

  const suppressed = (userInitiated: boolean) =>
    document.body.classList.contains("ll-pitch-overlay-open") ||
    document.body.classList.contains("ll-showreel-open") ||
    (reduced && !userInitiated) ||
    document.hidden ||
    !heroVisible ||
    video?.dataset.userPaused === "true";
  const play = (userInitiated = false) => {
    if (!video || suppressed(userInitiated)) return;
    video.play()?.catch((error: Error) => {
      if (error?.name === "AbortError") return;
      // Some browsers refuse even muted autoplay until the visitor interacts; the poster stays meanwhile.
      if (error?.name === "NotAllowedError") return retryOnFirstGesture(scope, () => play());
      console.warn("The hero film could not be played.", error);
    });
  };

  const update = () => {
    document.body.classList.toggle("is-past-home-hero", scrollY > hero.offsetHeight * SCROLL.HERO_PAST_THRESHOLD);
    hero.style.setProperty("--ll-hero-scroll", "0");
    hero.style.setProperty("--ll-hero-line-scale", "1");
  };
  const requestUpdate = () => scheduleFrame("home-hero", update);
  scope.add(() => document.body.classList.remove("is-past-home-hero"));

  if (video && videoToggle) {
    const sync = () => {
      videoToggle.textContent = video.paused ? "Play film" : "Pause film";
      videoToggle.setAttribute("aria-label", video.paused ? "Play hero film" : "Pause hero film");
    };
    scope.on(videoToggle, "click", () => {
      if (video.paused) {
        video.dataset.userPaused = "false";
        play(true);
      } else {
        video.dataset.userPaused = "true";
        video.pause();
      }
    });
    scope.on(video, "play", sync);
    scope.on(video, "pause", sync);
    sync();
  }

  update();
  scope.on(window, "scroll", requestUpdate, { passive: true });
  scope.on(window, "resize", requestUpdate, { passive: true });
  if (!video) return;
  scope.on(document, "visibilitychange", () => (document.hidden ? video.pause() : play()));
  scope
    .observer(
      new IntersectionObserver((entries) => {
        heroVisible = entries[0].isIntersecting;
        if (heroVisible) play();
        else video.pause();
      }),
    )
    .observe(hero);
}

export function setupHome(scope: Scope): void {
  if (!pageIs("home-index")) return;
  initServiceLinkState(scope);
  initSkillRowSelection(scope);
  initHomeHero(scope);
  initAboutVideos(scope);
  initManifestoReveal(scope);
  setupCaseReel(scope);
}
