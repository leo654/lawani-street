/**
 * "Selected work" reel on the home page (CaseReel.tsx, case-reel.css).
 *
 * The section is pinned with CSS sticky; this only reads how far it has been scrolled and writes
 * custom properties:
 *   - curtain: the first screen, while About lifts off the stage (the first picture settles);
 *   - one step per further case: its picture wipes up from the bottom edge (clip-path), with a
 *     little parallax on the picture it covers;
 *   - the line across the middle fills over all the cases.
 * The words change when a wipe passes halfway: the old lines leave upward, the new ones rise out of
 * masks. They are timed, not scrubbed, so text never stalls half drawn.
 */
import { all, pageIs } from "../dom";
import { gsap, ScrollTrigger } from "../gsap";
import { reducedMotion, scrollTo } from "../runtime";
import type { Scope } from "../scope";
import { groupLines, split } from "../text";

/** Share of each step held still before and after its wipe. */
const HOLD = 0.18;
/** Parallax travel, in % of the picture's height. */
const RISE = 4.5;
const SINK = 3.5;

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

type Slide = {
  root: HTMLElement;
  media: HTMLElement | null;
  lines: HTMLElement[];
  statement: HTMLElement | null;
  card: HTMLElement | null;
  video: HTMLVideoElement | null;
  /** Last written values, so a frame only touches what changed. */
  wipe: number;
  shift: number;
  zoom: number;
};

const SHOWN = { yPercent: 0, clipPath: "inset(0% 0% 0% 0%)" };
const BELOW = { yPercent: 100, clipPath: "inset(0% 0% 100% 0%)" };

export function setupCaseReel(scope: Scope): void {
  if (!pageIs("home-index")) return;
  const reel = document.querySelector<HTMLElement>("[data-case-reel]");
  const stage = reel?.querySelector<HTMLElement>("[data-reel-stage]");
  if (!reel || !stage || reducedMotion()) return;

  const fill = reel.querySelector<HTMLElement>("[data-reel-progress]");
  const slides: Slide[] = all("[data-reel-slide]", reel).map((root) => {
    const statement = root.querySelector<HTMLElement>("[data-reel-statement]");
    if (statement) split(scope, statement, "words");
    return {
      root,
      media: root.querySelector<HTMLElement>("[data-reel-media]"),
      lines: all("[data-reel-line]", root),
      statement,
      card: root.querySelector<HTMLElement>("[data-reel-card]"),
      video: root.querySelector<HTMLVideoElement>("[data-reel-video]"),
      wipe: -1,
      shift: NaN,
      zoom: NaN,
    };
  });
  if (!slides.length) return;

  const ease = gsap.parseEase("sine.inOut");
  const words = (slide: Slide) => (slide.statement ? all(".mk-line-inner", slide.statement) : []);
  const parts = (slide: Slide) => [...slide.lines, ...words(slide), ...(slide.card ? [slide.card] : [])];

  let active = 0;
  let inView = false;
  /** Which cases have any of their picture on screen (a film plays only then). */
  let visible = slides.map((_, index) => index === 0);

  /* ---------------------------------------------------------------- words */

  const syncVideos = () =>
    slides.forEach((slide, index) => {
      const video = slide.video;
      if (!video) return;
      const showing = inView && !document.hidden && visible[index];
      // The film one case ahead starts loading while this one shows, so it is ready for its wipe.
      if (showing || (inView && visible[index - 1])) {
        if (video.preload !== "auto") video.preload = "auto";
      }
      if (showing) {
        video.muted = true;
        if (video.paused) video.play()?.catch(() => {});
      } else if (!video.paused) video.pause();
    });

  /*
   * Each case has at most one running timeline. It is killed (never left to finish) before the case
   * starts another: a leave that finished late would otherwise hide a case that had just come back.
   */
  const running = new Map<Slide, gsap.core.Timeline>();
  /* Only this file's own properties: nothing else's tweens on these elements are touched. */
  const stop = (slide: Slide) => {
    running.get(slide)?.kill();
    running.delete(slide);
    gsap.killTweensOf(slide.lines, "yPercent,clipPath");
    gsap.killTweensOf(words(slide), "yPercent");
    if (slide.card) gsap.killTweensOf(slide.card, "autoAlpha,y");
  };

  const hide = (slide: Slide) => {
    stop(slide);
    gsap.set(slide.lines, BELOW);
    gsap.set(words(slide), { yPercent: 100 });
    if (slide.card) gsap.set(slide.card, { autoAlpha: 0, y: 18 });
  };

  const leave = (slide: Slide) => {
    stop(slide);
    slide.root.classList.add("is-leaving");
    const timeline = gsap.timeline({
      onComplete: () => {
        running.delete(slide);
        slide.root.classList.remove("is-leaving");
        if (!slide.root.classList.contains("is-active")) hide(slide);
      },
    });
    timeline.to([...slide.lines, ...words(slide)], { yPercent: -100, duration: 0.3, ease: "power2.in", stagger: 0.01 }, 0);
    timeline.to(slide.lines, { clipPath: "inset(100% 0% 0% 0%)", duration: 0.3, ease: "power2.in", stagger: 0.01 }, 0);
    if (slide.card) timeline.to(slide.card, { autoAlpha: 0, y: -10, duration: 0.3, ease: "power2.in" }, 0);
    running.set(slide, timeline);
  };

  const enter = (slide: Slide) => {
    hide(slide);
    slide.root.classList.remove("is-leaving");
    const timeline = gsap.timeline({ delay: 0.2, onComplete: () => running.delete(slide) });
    timeline.to(slide.lines, { ...SHOWN, duration: 0.7, ease: "expo.out", stagger: 0.05, clearProps: "clipPath" }, 0);
    if (slide.statement) {
      groupLines(slide.statement).forEach((line, index) => {
        timeline.to(line, { yPercent: 0, duration: 0.8, ease: "expo.out" }, 0.08 + index * 0.07);
      });
    }
    if (slide.card) timeline.to(slide.card, { autoAlpha: 1, y: 0, duration: 0.7, ease: "expo.out" }, 0.2);
    running.set(slide, timeline);
  };

  const setActive = (next: number) => {
    if (next === active) return;
    const previous = active;
    active = next;
    slides.forEach((slide, index) => {
      slide.root.classList.toggle("is-active", index === next);
      if (index === next) enter(slide);
      else if (index === previous) leave(slide);
      else if (slide.root.classList.contains("is-leaving")) {
        slide.root.classList.remove("is-leaving");
        hide(slide);
      }
    });
    syncVideos();
  };

  // Only the first case's words show at the start.
  slides.forEach((slide, index) => index > 0 && hide(slide));

  /* ---------------------------------------------------------------- scroll */

  let curtain = 0;
  let step = 0;
  let total = 0;
  let progress = -1;

  const measure = (trigger: ScrollTrigger) => {
    total = Math.max(1, trigger.end - trigger.start);
    curtain = Math.min(stage.offsetHeight, total);
    step = slides.length > 1 ? (total - curtain) / (slides.length - 1) : 0;
  };

  const write = (slide: Slide, wipe: number, shift: number, zoom: number) => {
    const style = slide.root.style;
    if (Math.abs(wipe - slide.wipe) > 0.0005) {
      slide.wipe = wipe;
      style.setProperty("--wipe", wipe.toFixed(4));
    }
    if (!slide.media) return;
    if (Math.abs(shift - slide.shift) > 0.005) {
      slide.shift = shift;
      slide.media.style.setProperty("--shift", `${shift.toFixed(3)}%`);
    }
    if (Math.abs(zoom - slide.zoom) > 0.0002) {
      slide.zoom = zoom;
      slide.media.style.setProperty("--zoom", zoom.toFixed(4));
    }
  };

  const render = (scrolled: number) => {
    const lifted = clamp01(scrolled / Math.max(1, curtain));
    const wipes = slides.map((_, index) => {
      if (index === 0) return 1;
      const t = (scrolled - curtain - (index - 1) * step) / Math.max(1, step);
      return ease(clamp01((t - HOLD) / (1 - 2 * HOLD)));
    });
    slides.forEach((slide, index) => {
      const covered = wipes[index + 1] ?? 0;
      const rising = index === 0 ? 1 - ease(lifted) : 1 - wipes[index];
      write(slide, wipes[index], rising * RISE - covered * SINK, index === 0 ? 1 + (1 - ease(lifted)) * 0.05 : 1);
    });

    const filled = slides.length > 1 ? clamp01((scrolled - curtain) / Math.max(1, total - curtain)) : lifted;
    if (fill && Math.abs(filled - progress) > 0.0005) {
      progress = filled;
      fill.style.setProperty("--reel-progress", filled.toFixed(4));
    }

    const nowVisible = wipes.map((wipe, index) => wipe > 0.001 && (wipes[index + 1] ?? 0) < 0.999);
    if (nowVisible.some((value, index) => value !== visible[index])) {
      visible = nowVisible;
      syncVideos();
    }

    let next = 0;
    wipes.forEach((wipe, index) => {
      if (wipe >= 0.5) next = index;
    });
    setActive(next);
  };

  const trigger = ScrollTrigger.create({
    trigger: reel,
    start: "top top",
    end: "bottom bottom",
    onRefresh: (self) => {
      measure(self);
      render(self.scroll() - self.start);
    },
    onUpdate: (self) => render(self.scroll() - self.start),
  });
  measure(trigger);
  render(trigger.scroll() - trigger.start);

  /* A keyboard visitor tabbing into a case is taken to the part of the reel where it shows. */
  scope.on(reel, "focusin", (event: FocusEvent) => {
    const slide = (event.target as Element | null)?.closest<HTMLElement>("[data-reel-slide]");
    const index = slides.findIndex((item) => item.root === slide);
    if (index < 0) return;
    const scrolled = trigger.scroll() - trigger.start;
    const offset = index === 0 ? curtain + step * HOLD * 0.5 : curtain + step * (index - HOLD * 0.5);
    const showing = index === active && scrolled >= curtain - 1 && scrolled <= total;
    if (showing) return;
    scrollTo(Math.round(trigger.start + offset), { immediate: true, force: true });
    ScrollTrigger.update();
  });

  /* Films play only while some of their picture is on screen. */
  if (slides.some((slide) => slide.video)) {
    scope
      .observer(
        new IntersectionObserver((entries) => {
          inView = entries[0].isIntersecting;
          syncVideos();
        }),
      )
      .observe(stage);
    scope.on(document, "visibilitychange", syncVideos);
  }

  scope.add(() => {
    trigger.kill();
    slides.forEach((slide, index) => {
      stop(slide);
      gsap.set(parts(slide), { clearProps: "transform,clipPath,opacity,visibility" });
      slide.root.classList.toggle("is-active", index === 0);
      slide.root.classList.remove("is-leaving");
      slide.root.style.removeProperty("--wipe");
      slide.media?.style.removeProperty("--shift");
      slide.media?.style.removeProperty("--zoom");
      slide.video?.pause();
    });
    fill?.style.removeProperty("--reel-progress");
  });
}
