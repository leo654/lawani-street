/*
 * Lawani St. motion kit
 * ---------------------------------------------------------------------------
 * Macro motion: first-visit preloader, page intros, hero scroll choreography, clip-reveal media,
 * stripe edges on accent sections and footers. Micro motion: split-text reveals (chars, lines,
 * opacity, fill), decoding labels, hover shuffles, letter rolls, drawn rules, underlines, velocity
 * marquee, drag-to-scroll galleries, copy-email.
 *
 * Every effect is opt-out with data-mk-text="none" / data-mk-off, and the whole kit stands down for
 * prefers-reduced-motion. Everything it adds to the page is removed again when its scope is disposed.
 */
import { flashCursor } from "./Cursor";
import { addClass, all, insert, pageIs, replaceChildren, replaceNode, setAttr } from "./dom";
import { gsap, ScrollTrigger } from "./gsap";
import { finePointer, motionState, reducedMotion, scrollTo } from "./runtime";
import { session } from "@/lib/storage";
import { decodeText, groupLines, shuffleText, split } from "./text";
import type { MotionScope } from "./useMotion";

const EXPO = "expo.inOut";
const SKIP_TEXT =
  "[data-mk-text='none'], [aria-hidden='true'], [hidden], [inert], .ll-visually-hidden, .lwa-project__detail, form, .ll-button, .ll-menu-row, header, .mk-preloader, .cookie-consent, [data-ll-clock]";

type Page = { home: boolean; work: boolean; caseStudy: boolean; contact: boolean; deck: boolean; privacy: boolean; error: boolean };

const transparent = (colour: string | null | undefined) => !colour || colour === "transparent" || /rgba\(.*,\s*0\)$/.test(colour);
const opaque = (colour: string | null | undefined) => (transparent(colour) ? null : colour!);
const background = (node: Element) => getComputedStyle(node).backgroundColor;

/** Outline buttons have no surface of their own, so they read the section behind them (button-unified.css paints the two). */
function tagButtonSurfaces(scope: MotionScope) {
  const OUTLINE =
    ".ll-button:not(.ll-button--square, .ll-button--solid, .ll-button--glass, .ll-button--media, .ll-sound-toggle, .ll-theme-toggle, .ll-mobile-menu__cta, .ll-mobile-menu__pitch)";
  all(OUTLINE).forEach((button) => {
    let node = button.parentElement;
    let rgb: number[] | null = null;
    while (node && !rgb) {
      const match = /rgba?\(([^)]+)\)/.exec(background(node) || "");
      if (match) {
        const c = match[1].split(",").map(parseFloat);
        if (c.length < 4 || c[3] > 0.5) rgb = c;
      }
      node = node.parentElement;
    }
    rgb ??= [244, 242, 236];
    const light = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 > 0.5;
    button.classList.toggle("is-on-light", light);
    button.classList.toggle("is-on-dark", !light);
    scope.add(() => button.classList.remove("is-on-light", "is-on-dark"));
  });
}

function clearFirstPaintGuards() {
  document.documentElement.classList.remove("mk-preloading", "mk-arriving", "mk-intro-pending");
}

export type MotionKitApi = {
  /** Picks up .ll-reveal blocks added after the kit started. */
  revealBlocks: () => void;
};

/** Starts the motion kit for the page in view. */
export function bootMotionKit(scope: MotionScope): MotionKitApi {
  const root = document.documentElement;
  const body = document.body;
  const page: Page = {
    home: pageIs("home-index"),
    work: pageIs("work-index"),
    caseStudy: pageIs("case-study"),
    contact: pageIs("ll-contact-page"),
    deck: pageIs("ll-deck-page"),
    privacy: pageIs("cookie-privacy-page"),
    error: pageIs("ll-error-page"),
  };
  const fine = finePointer();
  const booted = () => {
    motionState.booted = true;
    window.dispatchEvent(new CustomEvent("mk:booted"));
  };
  scope.add(() => {
    motionState.booted = false;
    motionState.active = false;
  });

  tagButtonSurfaces(scope);

  if (reducedMotion()) {
    clearFirstPaintGuards();
    all(".ll-reveal").forEach((node) => node.classList.add("is-visible"));
    motionState.active = false;
    booted();
    return { revealBlocks: () => {} };
  }

  motionState.active = true;
  addClass(scope, root, "mk-ready");

  const isSkipped = (node: Element | null) =>
    !node || node.hasAttribute("data-mk-done") || Boolean(node.closest(SKIP_TEXT)) || node.getClientRects().length === 0;

  /* -------------------------------------------------------------------
     Text reveals
       slide   = letters roll in from above (replays on re-entry)
       blur    = letters sharpen out of a blur (scrubbed)
       opacity = words lift from 10% to full (scrubbed)
       fill    = one colour sweep through the text (scrubbed)
       decode  = glyph shuffle on entry
       lines   = lines rise out of masks (reset when scrolled back above)
     ------------------------------------------------------------------- */
  const TEXT_RULES: Array<{ mode: "slide" | "blur" | "opacity" | "fill" | "decode" | "lines"; selector: string }> = [
    { mode: "slide", selector: "main h2, footer h2, .cs-footer h2, .lwa-footer h2, [data-mk-text='slide'], [data-mk-text='chars']" },
    { mode: "blur", selector: ".cs-story__lead, [data-mk-text='blur']" },
    { mode: "opacity", selector: ".ll-skill-sets__copy, [data-mk-text='opacity']" },
    { mode: "fill", selector: ".ll-manifesto__copy > p, [data-mk-text='fill']" },
    { mode: "decode", selector: ".ll-label, .lwa-kicker, .cs-story__label, .ll-skill-sets__eyebrow, .cs-tags li, .lwa-project__tags span, [data-mk-text='decode']" },
    { mode: "lines", selector: "main p, main h3, main blockquote, main li > p, [data-mk-text='lines']" },
  ];

  const revealLines = (node: Element, delay = 0) => {
    const timeline = gsap.timeline({ delay });
    groupLines(node).forEach((line, index) => {
      timeline.fromTo(line, { yPercent: 100 }, { yPercent: 0, duration: 0.5, ease: "expo.out" }, index * 0.1);
    });
    return timeline;
  };

  // Every letter holds two stacked copies so the roll never shows an empty slot.
  const cloneChars = (node: Element) => {
    all(".mk-char", node).forEach((character) => {
      if (character.childElementCount) return;
      const glyph = character.textContent ?? "";
      character.textContent = "";
      for (const name of ["mk-char__a", "mk-char__b"]) {
        const copy = document.createElement("span");
        copy.className = name;
        copy.textContent = glyph;
        character.appendChild(copy);
      }
    });
  };

  const setupText = (node: HTMLElement, mode: (typeof TEXT_RULES)[number]["mode"]) => {
    if (isSkipped(node)) return;
    setAttr(scope, node, "data-mk-done", mode);

    if (mode === "decode") {
      ScrollTrigger.create({ trigger: node, start: "top 92%", once: true, onEnter: () => decodeText(node, 0.8) });
      return;
    }

    if (mode === "slide") {
      split(scope, node, "chars");
      cloneChars(node);
      addClass(scope, node, "mk-slide");
      const chars = all(".mk-char", node);
      // At most 30 random letters move; the rest are simply in place.
      const moving = chars.length > 30 ? gsap.utils.shuffle(chars.slice()).slice(0, 30) : chars;
      const tween = gsap.fromTo(
        moving,
        { yPercent: -100 },
        { yPercent: 0, duration: 0.75, ease: EXPO, stagger: { each: 0.0075, from: "random" }, paused: true, onComplete: () => node.classList.remove("is-rolling") },
      );
      node.classList.add("is-rolling");
      scope.add(() => node.classList.remove("is-rolling"));
      ScrollTrigger.create({
        trigger: node,
        start: "top 85%",
        onEnter: () => {
          node.classList.add("is-rolling");
          tween.restart();
        },
        onLeaveBack: () => {
          tween.pause(0);
          node.classList.add("is-rolling");
        },
      });
      return;
    }

    if (mode === "blur") {
      split(scope, node, "chars");
      const glyphs = all(".mk-char", node);
      const colour = getComputedStyle(node).color;
      gsap.set(glyphs, { opacity: 0, x: -6, textShadow: `${colour} 0px 0px 12px` });
      gsap.to(glyphs, {
        opacity: 1,
        x: 0,
        textShadow: `${colour} 0px 0px 0px`,
        duration: 0.75,
        stagger: 0.1,
        ease: "none",
        scrollTrigger: { trigger: node, start: "top 85%", end: () => `+=${node.offsetHeight}`, scrub: 1, invalidateOnRefresh: true },
      });
      return;
    }

    if (mode === "opacity") {
      split(scope, node, "words");
      gsap.fromTo(
        all(".mk-word", node),
        { opacity: 0.1 },
        {
          opacity: 1,
          duration: 0.3,
          stagger: 0.3,
          ease: "none",
          scrollTrigger: { trigger: node, start: "top 85%", end: () => `+=${node.offsetHeight}`, scrub: 1, invalidateOnRefresh: true },
        },
      );
      return;
    }

    if (mode === "fill") {
      // One inline run, so the sweep travels line by line.
      const run = document.createElement("span");
      run.className = "mk-fill";
      const originals = Array.from(node.childNodes);
      run.append(...originals);
      node.appendChild(run);
      scope.add(() => {
        node.append(...originals);
        run.remove();
      });
      setAttr(scope, node, "data-mk-split", "fill");
      gsap.to(run, {
        backgroundSize: "100% 100%",
        duration: 0.5,
        ease: "none",
        scrollTrigger: { trigger: run, start: "top 85%", end: () => `+=${run.offsetHeight}`, scrub: 2, invalidateOnRefresh: true },
      });
      return;
    }

    // lines
    split(scope, node, "words");
    const inners = all(".mk-line-inner", node);
    gsap.set(inners, { yPercent: 100 });
    let lineTimeline: gsap.core.Timeline | null = null;
    ScrollTrigger.create({
      trigger: node,
      start: "top 80%",
      onEnter: () => {
        if (!lineTimeline || !lineTimeline.isActive()) lineTimeline = scope.gsap(() => revealLines(node));
      },
    });
    ScrollTrigger.create({
      trigger: node,
      start: "top 100%",
      onLeaveBack: () => {
        lineTimeline?.kill();
        lineTimeline = null;
        gsap.set(inners, { yPercent: 100 });
      },
    });
  };

  const initText = (container: Element | null) => {
    if (!container) return;
    TEXT_RULES.forEach((rule) => {
      all(rule.selector, container).forEach((node) => {
        if (node.hasAttribute("data-mk-done")) return;
        // Footers keep their body text static so nothing shifts at the end of the page; only the
        // headline rolls in (one-shot, not scrubbed).
        if (node.closest("footer") && !(rule.mode === "slide" && node.matches("h2"))) return;
        if (rule.mode === "lines" && node.querySelector("p, h1, h2, h3, ul, ol, div")) return;
        if (node.matches("main h1")) return;
        if ((rule.mode === "slide" || rule.mode === "blur" || rule.mode === "lines") && node.closest("a, button")) return;
        setupText(node, rule.mode);
      });
    });
  };

  /* -------------------------------------------------------------------
     Page intro (after the preloader / arrival curtain / straight away)
     ------------------------------------------------------------------- */
  const buildIntro = () => {
    const timeline = gsap.timeline({ paused: true, defaults: { ease: EXPO } });
    const header = all(".ll-floating-header > *");
    if (header.length) timeline.fromTo(header, { yPercent: -180 }, { yPercent: 0, duration: 1.2, stagger: 0.08, clearProps: "transform" }, 0.15);

    // Each title line rises out of its mask with opacity: 1.5s minus 0.2s per line, lines 0.1s apart.
    const captionStart = page.home ? 0.55 : 0.2;
    const heading = document.querySelector<HTMLElement>("main h1");
    if (heading && !heading.closest("[aria-hidden='true'], [hidden]")) {
      split(scope, heading, "words");
      setAttr(scope, heading, "data-mk-done", "intro");
      groupLines(heading).forEach((line, index) => {
        gsap.set(line, { yPercent: 100, opacity: 0 });
        timeline.to(line, { yPercent: 0, opacity: 1, duration: Math.max(0.5, 1.5 - index * 0.2), ease: "expo.out" }, captionStart + index * 0.1);
      });
    }

    // Subtitles and info lines: words per line, 0.05s between lines, 0.1s after the title.
    const subtitleSelector = page.home
      ? ".ll-home-hero__label, .ll-home-hero__intro"
      : page.caseStudy
        ? ".cs-hero__meta li"
        : page.work
          ? ".lwa-kicker, .lwa-hero__intro"
          : page.contact
            ? ".contact-intro p"
            : page.privacy
              ? "main > p, main section > p"
              : page.error
                ? "main p"
                : null;
    if (subtitleSelector) {
      let lineIndex = 0;
      all(subtitleSelector)
        .slice(0, 8)
        .forEach((subtitle) => {
          if (subtitle.closest("[aria-hidden='true'], [hidden]") || subtitle.getClientRects().length === 0) return;
          split(scope, subtitle, "words");
          setAttr(scope, subtitle, "data-mk-done", "intro");
          groupLines(subtitle).forEach((line) => {
            const index = lineIndex++;
            gsap.set(line, { yPercent: 100, opacity: 0 });
            timeline.to(line, { yPercent: 0, opacity: 1, duration: Math.max(0.6, 1.5 - index * 0.1), ease: "expo.out" }, captionStart + 0.1 + index * 0.05);
          });
        });
    }

    // The hero footer rises as the caption lands; its border draws.
    if (page.home) {
      const rail = all(".ll-home-hero__rail > *:not(.ll-home-hero__rail-line)");
      if (rail.length) timeline.fromTo(rail, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "sine.out" }, captionStart + 0.3);
      const line = document.querySelector(".ll-home-hero__rail-line");
      if (line) timeline.fromTo(line, { scaleX: 0, transformOrigin: "0 50%" }, { scaleX: 1, duration: 0.5, ease: "power1.inOut" }, captionStart + 0.3);
    }

    if (page.contact) {
      const fields = all(".contact-form > *").slice(0, 10);
      if (fields.length) timeline.fromTo(fields, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.05, ease: "expo.out", clearProps: "transform" }, 0.75);
    }
    return timeline;
  };

  let intro: gsap.core.Timeline | null = null;
  let introStarted = false;
  const startIntro = () => {
    if (introStarted || scope.isDisposed) return;
    introStarted = true;
    root.classList.remove("mk-intro-pending");
    intro?.play(0);
    window.dispatchEvent(new CustomEvent("mk:intro"));
    scope.timeout(() => ScrollTrigger.refresh(), 1200);
  };

  /* -------------------------------------------------------------------
     Preloader (first visit of the session)
     ------------------------------------------------------------------- */
  const runPreloader = () => {
    const loader = document.createElement("div");
    loader.className = "mk-preloader";
    loader.setAttribute("aria-hidden", "true");
    loader.innerHTML =
      '<div class="mk-preloader__columns"><span></span><span></span><span></span><span></span></div>' +
      '<div class="mk-preloader__top">' +
      '<span class="mk-preloader__mask"><span>Lawani St.</span></span>' +
      '<span class="mk-preloader__mask"><span>London / Everywhere</span></span>' +
      "</div>" +
      "<div></div>" +
      '<div class="mk-preloader__bottom">' +
      '<span class="mk-preloader__mask"><span data-mk-loader-label>Loading</span></span>' +
      '<span class="mk-preloader__mask mk-preloader__counter"><span data-mk-loader-count>000</span></span>' +
      "</div>" +
      '<div class="mk-preloader__track"><span></span></div>';
    insert(scope, body, loader);

    const masks = all(".mk-preloader__mask > span", loader);
    const count = loader.querySelector<HTMLElement>("[data-mk-loader-count]")!;
    const label = loader.querySelector<HTMLElement>("[data-mk-loader-label]")!;
    const bar = loader.querySelector<HTMLElement>(".mk-preloader__track > span")!;
    const columns = all(".mk-preloader__columns > span", loader);
    const state = { value: 0 };
    const startedAt = performance.now();
    const minimum = 1500;
    let exiting = false;

    gsap.fromTo(masks, { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: "expo.out" });
    const labelTimer = scope.interval(() => shuffleText(label, { iterations: 6, speed: 45 }), 900);
    const render = () => {
      count.textContent = String(Math.round(state.value)).padStart(3, "0");
      bar.style.transform = `scaleX(${(state.value / 100).toFixed(3)})`;
    };
    const crawl = gsap.to(state, { value: 86, duration: 2.6, ease: "power2.out", onUpdate: render });

    const exit = () => {
      if (exiting || scope.isDisposed) return;
      exiting = true;
      crawl.kill();
      clearInterval(labelTimer);
      session.setItem("mk-preloaded", "1");
      scope.gsap(() => {
        const timeline = gsap.timeline({ onComplete: () => loader.remove() });
        timeline.to(state, { value: 100, duration: 0.55, ease: "power2.inOut", onUpdate: render });
        timeline.to(masks, { yPercent: -110, duration: 0.7, stagger: 0.04, ease: "power3.in" }, "+=0.12");
        timeline.to(bar.parentNode, { autoAlpha: 0, duration: 0.3 }, "<");
        timeline.add(() => root.classList.remove("mk-preloading"), ">-0.05");
        // The four columns lift away in a staggered order.
        [1, 3, 0, 2].forEach((columnIndex, order) => {
          timeline.to(columns[columnIndex], { scaleY: 0, duration: 1.15, ease: EXPO }, `columns+=${order * 0.07}`);
        });
        timeline.add(startIntro, "columns+=0.4");
      });
    };
    const maybeExit = () => scope.timeout(exit, Math.max(0, minimum - (performance.now() - startedAt)));
    if (document.readyState === "complete") maybeExit();
    else scope.on(window, "load", maybeExit, { once: true });
    scope.timeout(exit, 6000);
  };

  /* -------------------------------------------------------------------
     Media: clip reveal, thumbnail rails
     ------------------------------------------------------------------- */
  const initMedia = () => {
    all(".cs-gallery figure, .cs-story__media, .ll-manifesto__portrait, .ll-manifesto__gallery figure, [data-mk-media]")
      .filter((frame) => !frame.hasAttribute("data-mk-off") && !frame.querySelector("iframe") && frame.querySelector("img, video") && !frame.closest("[aria-hidden='true'], [hidden]"))
      .forEach((frame) => {
        addClass(scope, frame, "mk-media");
        gsap.set(frame, { clipPath: "inset(100% 0% 0% 0%)" });
        ScrollTrigger.create({
          trigger: frame,
          start: "top 92%",
          once: true,
          onEnter: () => gsap.to(frame, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: EXPO, clearProps: "clipPath" }),
        });
      });

    all(".lwa-project__rail").forEach((rail) => {
      const thumbs = all("img", rail);
      if (!thumbs.length) return;
      gsap.set(thumbs, { clipPath: "inset(100% 0% 0% 0%)" });
      ScrollTrigger.create({
        trigger: rail,
        start: "top 94%",
        once: true,
        onEnter: () => gsap.to(thumbs, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, stagger: 0.07, ease: EXPO, clearProps: "clipPath" }),
      });
    });
  };

  /* -------------------------------------------------------------------
     Hero scroll choreography
     ------------------------------------------------------------------- */
  const initHeroScroll = () => {
    // The home hero film stays untouched; its caption fades as the hero scrolls away.
    if (page.home) {
      const hero = document.querySelector<HTMLElement>(".ll-home-hero");
      if (!hero) return;
      ScrollTrigger.create({
        trigger: hero,
        start: "top top",
        end: "bottom top",
        toggleClass: { targets: hero, className: "mk-onscreen" },
        onToggle: (self) => hero.classList.toggle("mk-offscreen", !self.isActive && self.progress >= 1),
      });
      scope.add(() => hero.classList.remove("mk-onscreen", "mk-offscreen"));
      const caption = all(".ll-home-hero__message, .ll-home-hero__intro", hero);
      if (caption.length) {
        gsap.to(caption, {
          opacity: 0,
          yPercent: 10,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: () => `+=${hero.offsetHeight * 0.75}`, scrub: true, invalidateOnRefresh: true },
        });
      }
      return;
    }
    // The caption fades out and drifts 10% down while the hero scrolls away.
    const caption = document.querySelector<HTMLElement>(".cs-hero, .lwa-hero");
    if (caption) {
      gsap.to(caption, {
        opacity: 0,
        yPercent: 10,
        ease: "none",
        scrollTrigger: { trigger: caption, start: "top top", end: () => `+=${caption.offsetHeight}`, scrub: true, invalidateOnRefresh: true },
      });
    }
  };

  /* -------------------------------------------------------------------
     Stripe edges: footers and accent sections
     ------------------------------------------------------------------- */
  const solidBackground = (node: Element) => {
    for (const candidate of [node, ...Array.from(node.children)]) {
      const colour = background(candidate);
      if (!transparent(colour)) return colour;
    }
    return null;
  };

  // Colour of whatever sits directly above a section: walk down the last children of the previous
  // sibling. Only blocks spanning the section's full width count (not buttons or links).
  const colourAbove = (section: Element) => {
    let node = section.previousElementSibling;
    let found: string | null = null;
    const minWidth = section.getBoundingClientRect().width - 2;
    for (let depth = 0; node && depth < 4; depth += 1) {
      if (node.matches("a, button, [role='button']") || node.getBoundingClientRect().width < minWidth) break;
      found = opaque(background(node)) || found;
      node = node.lastElementChild;
    }
    return found || opaque(background(section.parentElement!)) || opaque(background(body)) || opaque(background(root));
  };

  // Within every group of three stripes: middle, left, right.
  const stripeOrder = (stripes: Element[]) => {
    const ordered: Element[] = [];
    for (let group = 0; group < stripes.length; group += 3) {
      [1, 0, 2].forEach((offset) => stripes[group + offset] && ordered.push(stripes[group + offset]));
    }
    return ordered;
  };

  const makeStripes = (className: string, colour: string) => {
    const cover = document.createElement("div");
    cover.className = className;
    cover.setAttribute("aria-hidden", "true");
    cover.style.setProperty("--mk-stripe-color", colour);
    const count = innerWidth < 720 ? 5 : 9;
    for (let index = 0; index < count; index += 1) cover.appendChild(document.createElement("span"));
    return cover;
  };

  /*
   * Footers are always the last thing on the page, so a trigger like "top 35%" may never be reached.
   * Every footer animation therefore runs on one scrubbed timeline whose end is clamped to the real
   * maximum scroll, so it always finishes exactly at the bottom.
   */
  const footerRange = (section: Element, endFraction: number) => {
    const top = () => section.getBoundingClientRect().top + scrollY;
    return {
      start: () => Math.max(0, top() - innerHeight),
      end: () => {
        const startAt = Math.max(0, top() - innerHeight);
        return Math.max(startAt + 1, Math.min(top() - innerHeight * endFraction, ScrollTrigger.maxScroll(window) - 2));
      },
    };
  };

  const initFooters = () => {
    all(".ll-footer, .cs-footer, .lwa-footer, [data-mk-stripes]").forEach((section) => {
      if (section.hasAttribute("data-mk-off")) return;
      const own = solidBackground(section);
      const outside = colourAbove(section);
      let stripes: HTMLElement | null = null;
      if (own && outside && own !== outside) {
        addClass(scope, section, "mk-stripes-host");
        stripes = makeStripes("mk-stripes", outside);
        insert(scope, section, stripes, section.firstChild);
      }
      // Only the stripe edge runs here (the wordmark reveal lives with the footer); a scrubbed content
      // "lift" is opt-in (data-mk-footer-lift) because it keeps moving after scrolling stops.
      const inner = section.querySelector("[data-mk-footer-lift]");
      if (!stripes && !inner) return;
      const range = footerRange(section, 0.2);
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: section, start: range.start, end: range.end, scrub: 0.8, invalidateOnRefresh: true },
      });
      if (stripes) {
        // The section above drips away in uneven bands, finishing ~70% through.
        stripeOrder(Array.from(stripes.children)).forEach((stripe, order) => {
          timeline.fromTo(stripe, { scaleY: 1 }, { scaleY: 0, duration: 0.3 }, order * 0.045);
        });
      }
      if (inner) timeline.fromTo(inner, { y: () => -0.16 * innerHeight }, { y: 0, duration: 1 }, 0);
      else timeline.to({}, { duration: 1 }, 0);
    });
  };

  const channels = (colour: string) => (colour.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
  const distinct = (first: string | null, second: string | null) => {
    if (!first || !second) return true;
    const a = channels(first);
    const b = channels(second);
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 48;
  };

  /*
   * Section transitions: where an accent section's colour differs from its neighbour, the neighbour's
   * colour hangs over the edge in stripes that retract (top) or grow (bottom) on scroll.
   */
  const initSectionStripes = () => {
    const main = document.querySelector("main");
    if (!main) return;
    const sections = Array.from(main.children).filter((node): node is HTMLElement => {
      if (!(node instanceof HTMLElement) || !/^(SECTION|DIV|ARTICLE)$/.test(node.tagName)) return false;
      if (node.matches("[hidden], [aria-hidden='true'], .cookie-consent, .ll-hero-showreel")) return false;
      const style = getComputedStyle(node);
      return style.display !== "none" && style.position !== "fixed" && style.position !== "absolute" && node.offsetHeight > 120;
    });
    const ground = opaque(background(body)) || opaque(background(root));
    sections.forEach((section, index) => {
      if (section.hasAttribute("data-mk-off") || section.matches(".ll-home-hero, .cs-hero, .lwa-hero")) return;
      const own = opaque(background(section));
      // Only accent sections (clearly a different colour from the page) carry the transitions.
      if (!own || !distinct(own, ground)) return;
      const above = sections[index - 1] ? opaque(background(sections[index - 1])) : null;
      const below = sections[index + 1] ? opaque(background(sections[index + 1])) : null;
      if (above && distinct(above, own)) {
        addClass(scope, section, "mk-stripes-section");
        const top = makeStripes("mk-section-stripes mk-section-stripes--top", above);
        insert(scope, section, top, section.firstChild);
        const timeline = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: top, start: "top 100%", end: "+=220%", scrub: true, invalidateOnRefresh: true } });
        stripeOrder(Array.from(top.children)).forEach((stripe, order) => timeline.fromTo(stripe, { scaleY: 1 }, { scaleY: 0, duration: 0.1 }, order * 0.02));
      }
      if (below && distinct(below, own)) {
        addClass(scope, section, "mk-stripes-section");
        const bottom = makeStripes("mk-section-stripes mk-section-stripes--bottom", below);
        insert(scope, section, bottom);
        const timeline = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: bottom, start: "top 100%", end: "+=220%", scrub: true, invalidateOnRefresh: true } });
        stripeOrder(Array.from(bottom.children)).forEach((stripe, order) => timeline.fromTo(stripe, { scaleY: 0 }, { scaleY: 1, duration: 0.1 }, order * 0.02));
      }
    });
  };

  /* -------------------------------------------------------------------
     Rolling digit counters
     ------------------------------------------------------------------- */
  const buildDigit = (target: number, start: number) => {
    const column = document.createElement("span");
    column.className = "mk-count";
    const sizer = document.createElement("span");
    sizer.className = "mk-count__sizer";
    sizer.textContent = String(target);
    const inner = document.createElement("span");
    inner.className = "mk-count__inner";
    for (let lap = 0; lap < 2; lap += 1) {
      for (let digit = 0; digit <= 9; digit += 1) {
        const cell = document.createElement("span");
        cell.textContent = String(digit);
        cell.style.transform = `translateY(${100 * (lap * 10 + digit)}%)`;
        inner.appendChild(cell);
      }
    }
    column.append(sizer, inner);
    gsap.set(inner, { yPercent: -100 * start });
    return { column, inner, target, start };
  };

  const initCounters = () => {
    all(".ll-skill-category__count, [data-mk-counter]").forEach((node) => {
      if (node.hasAttribute("data-mk-counted") || isSkipped(node)) return;
      const text = node.textContent ?? "";
      if (!/\d/.test(text)) return;
      setAttr(scope, node, "data-mk-counted", "");
      setAttr(scope, node, "data-mk-done", "counter");
      if (!node.hasAttribute("aria-label")) setAttr(scope, node, "aria-label", text.trim());
      let startText = (node.getAttribute("data-mk-counter-start") || "").replace(/\D/g, "");
      const totalDigits = text.replace(/\D/g, "").length;
      while (startText.length < totalDigits) startText = `0${startText}`;
      const digits: ReturnType<typeof buildDigit>[] = [];
      const holder = document.createElement("span");
      holder.setAttribute("aria-hidden", "true");
      let digitIndex = 0;
      for (const character of Array.from(text)) {
        if (/\d/.test(character)) {
          const built = buildDigit(parseInt(character, 10), parseInt(startText[digitIndex], 10));
          digitIndex += 1;
          digits.push(built);
          holder.appendChild(built.column);
        } else {
          const plain = document.createElement("span");
          plain.className = "mk-count__plain";
          plain.textContent = character;
          holder.appendChild(plain);
        }
      }
      replaceChildren(scope, node, [holder]);
      const timeline = gsap.timeline({ paused: true });
      digits.forEach((digit, index) => {
        let stop = digit.target;
        if (digit.start > digit.target) stop = 10 + digit.target;
        if (digit.start === digit.target) stop = digit.start + 10;
        timeline.to(digit.inner, { yPercent: -100 * stop, duration: 1.1, ease: EXPO }, 0.12 * index);
      });
      ScrollTrigger.create({ trigger: node, start: "top 100%", once: true, onEnter: () => void timeline.play() });
    });
  };

  /* -------------------------------------------------------------------
     Grouped fades: items sharing a row fade in together with a 0.1s step.
     ------------------------------------------------------------------- */
  const GROUP_SELECTOR =
    "main .ll-button:not(.ll-home-hero .ll-button):not(.lwa-project__detail .ll-button):not(.cs-hero .ll-button):not(footer .ll-button):not(.cs-footer .ll-button):not(.lwa-footer .ll-button), .ll-skill-category li, .contact-email-alternative, .cs-story__credits li, [data-mk-animate]";
  const initGroupFades = () => {
    const rows: Array<{ top: number; nodes: HTMLElement[] }> = [];
    all(GROUP_SELECTOR)
      // [data-mk-own-motion]: a section that animates its own contents (the home page's Selected work reel).
      .filter((node) => !node.hasAttribute("data-mk-grouped") && !node.closest("[hidden], [aria-hidden='true'], header, .mk-preloader, .cookie-consent, [data-mk-own-motion]"))
      .forEach((node) => {
        setAttr(scope, node, "data-mk-grouped", "");
        const top = Math.round(node.getBoundingClientRect().top + scrollY);
        let row = rows.find((candidate) => Math.abs(candidate.top - top) < 5);
        if (!row) rows.push((row = { top, nodes: [] }));
        row.nodes.push(node);
      });
    rows.forEach((row) => {
      row.nodes.forEach((node, index) => {
        const offset = parseFloat(node.getAttribute("data-mk-animate") ?? "") || (node.matches("li") ? 20 : 0);
        gsap.set(node, { autoAlpha: 0, y: offset });
        ScrollTrigger.create({
          trigger: node,
          start: () => `top ${innerHeight * 0.85 + offset}px`,
          once: true,
          invalidateOnRefresh: true,
          onEnter: () => gsap.to(node, { autoAlpha: 1, y: 0, duration: 0.75, delay: 0.1 * index, ease: "expo.out", clearProps: "opacity,visibility,transform" }),
        });
      });
    });
  };

  /* -------------------------------------------------------------------
     Menu: items rise out of masks in order as the panel opens.
     ------------------------------------------------------------------- */
  const initMenuTimeline = () => {
    const menu = document.querySelector<HTMLElement>("[data-ll-mobile-menu]");
    if (!menu) return;
    addClass(scope, menu, "mk-menu");
    let running: gsap.core.Tween | null = null;
    const items = () =>
      all(
        ".ll-mobile-menu__nav > * > .ll-menu-row, .ll-mobile-menu__nav > .ll-menu-row, .ll-menu-group__items.is-open a, .ll-mobile-menu__actions > *, .ll-mobile-menu__cta, .ll-mobile-menu__footer",
        menu,
      ).filter((node) => node.offsetParent !== null);
    // Items start with the panel; the last is in place about 0.3s after the click.
    const play = (open: boolean) =>
      scope.gsap(() => {
        running?.kill();
        const list = items();
        running = open
          ? gsap.fromTo(
              list,
              { yPercent: 100, clipPath: "inset(0% 0% 100% 0%)" },
              { yPercent: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: "expo.out", stagger: 0.025, delay: 0, clearProps: "transform,clipPath" },
            )
          : gsap.to(list, { yPercent: -40, clipPath: "inset(0% 0% 100% 0%)", duration: 0.25, ease: "power3.in", stagger: 0.015, clearProps: "transform,clipPath" });
      });
    let wasOpen = menu.classList.contains("is-open");
    scope
      .observer(
        new MutationObserver(() => {
          const open = menu.classList.contains("is-open");
          if (open === wasOpen) return;
          wasOpen = open;
          play(open);
        }),
      )
      .observe(menu, { attributes: true, attributeFilter: ["class"] });
  };

  /* -------------------------------------------------------------------
     Drawn rules: borders draw in from the left.
     ------------------------------------------------------------------- */
  const initRules = () => {
    all(".lwa-project, .ll-footer__utility, [data-mk-rule]").forEach((host) => {
      const style = getComputedStyle(host);
      const side = parseFloat(style.borderTopWidth) > 0 ? "top" : parseFloat(style.borderBottomWidth) > 0 ? "bottom" : null;
      if (!side) return;
      const rule = document.createElement("span");
      rule.className = `mk-rule mk-rule--${side}`;
      rule.setAttribute("aria-hidden", "true");
      rule.style.setProperty("--mk-rule-color", side === "top" ? style.borderTopColor : style.borderBottomColor);
      addClass(scope, host, "mk-rule-host");
      host.style.setProperty(`border-${side}-color`, "transparent", "important");
      scope.add(() => host.style.removeProperty(`border-${side}-color`));
      insert(scope, host, rule);
      ScrollTrigger.create({ trigger: host, start: "top 90%", once: true, onEnter: () => gsap.to(rule, { scaleX: 1, duration: 0.5, ease: "power1.inOut" }) });
    });
  };

  /** Plain .ll-reveal blocks (the case study reveals its own). */
  const initBlockReveals = () => {
    if (page.caseStudy) return;
    all(".ll-reveal:not([data-mk-block])").forEach((node) => {
      setAttr(scope, node, "data-mk-block", "");
      ScrollTrigger.create({ trigger: node, start: "top 92%", once: true, onEnter: () => node.classList.add("is-visible") });
    });
  };

  /* Letter rolls (opt-in with data-mk-roll): the label lifts out while its copy rises from below. */
  const buildRoll = (text: string) => {
    const roll = document.createElement("span");
    roll.className = "mk-roll";
    roll.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "mk-roll__text";
    label.textContent = text;
    label.setAttribute("data-hover", text);
    roll.appendChild(label);
    return roll;
  };
  const initRolls = () => {
    all("[data-mk-roll]").forEach((control) => {
      if (control.classList.contains("mk-roll-trigger") || control.querySelector(".mk-roll, .ll-text-roll")) return;
      const label = Array.from(control.children).find(
        (child) =>
          child.tagName === "SPAN" && child.childElementCount === 0 && (child.textContent ?? "").trim() && child.getAttribute("aria-hidden") !== "true" && !child.classList.contains("ll-visually-hidden"),
      );
      let text: string;
      if (label) {
        text = (label.textContent ?? "").trim();
        replaceChildren(scope, label, [buildRoll(text)]);
      } else {
        const node = Array.from(control.childNodes).find((child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? "").trim());
        if (!node) return;
        text = (node.textContent ?? "").trim();
        const holder = document.createElement("span");
        holder.appendChild(buildRoll(text));
        replaceNode(scope, node as ChildNode, [holder]);
      }
      if (!control.hasAttribute("aria-label")) setAttr(scope, control, "aria-label", text);
      addClass(scope, control, "mk-roll-trigger");
    });
  };

  /* Hover shuffles and underlines. */
  const SHUFFLE_SELECTOR = ".ll-menu-row, .ll-footer__utility a, .lwa-filter button, .ll-menu-group__items a, [data-mk-shuffle]";
  const UNDERLINE_SELECTOR = ".ll-footer__utility nav a, .contact-email-alternative a, .cookie-privacy-page main a, [data-mk-underline]";
  const initHoverText = () => {
    all(UNDERLINE_SELECTOR).forEach((link) => {
      if (!link.classList.contains("ll-button") && !link.querySelector("svg")) addClass(scope, link, "mk-underline");
    });
    let lastTarget: Element | null = null;
    scope.on(document, "pointerover", (event) => {
      const control = (event.target as Element).closest?.(SHUFFLE_SELECTOR);
      if (!control || control === lastTarget) return;
      lastTarget = control;
      shuffleText(control);
    });
    scope.on(document, "pointerout", (event) => {
      if (lastTarget && !lastTarget.contains(event.relatedTarget as Node | null)) lastTarget = null;
    });
    scope.on(document, "focusin", (event) => {
      const control = (event.target as Element).closest?.(SHUFFLE_SELECTOR);
      if (control) shuffleText(control);
    });
  };

  /* -------------------------------------------------------------------
     Velocity marquee (client strip): scrolling speeds it up and flips it.
     ------------------------------------------------------------------- */
  let scrollVelocity = 0;
  const initMarquees = () => {
    const tracks = all(".ll-client-strip__track, [data-mk-marquee]");
    if (!tracks.length) return;
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: (self) => (scrollVelocity = self.getVelocity()) });
    tracks.forEach((track) => {
      const viewport = track.parentElement!;
      addClass(scope, track, "mk-marquee-driven");
      let x = 0;
      let direction = -1;
      let boost = 0;
      let dragging = false;
      let dragStart = 0;
      let dragOrigin = 0;
      let lastPointer = 0;
      let lastMoveTime = 0;
      let throwVelocity = 0;
      let half = 0;
      const measure = () => (half = track.scrollWidth / 2);
      measure();
      scope.on(window, "resize", measure);

      const tick = (_time: number, delta: number) => {
        if (!half) return;
        const step = delta / 16.67;
        if (!dragging) {
          if (Math.abs(scrollVelocity) > 30) direction = scrollVelocity > 0 ? -1 : 1;
          boost += (Math.min(Math.abs(scrollVelocity) / 220, 9) - boost) * 0.08;
          throwVelocity *= Math.pow(0.94, step);
          x += (direction * (0.6 + boost) + throwVelocity) * step;
        }
        x = gsap.utils.wrap(-half, 0, x);
        track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      };
      gsap.ticker.add(tick);
      scope.add(() => {
        gsap.ticker.remove(tick);
        track.style.removeProperty("transform");
      });

      if (!fine) return;
      addClass(scope, viewport, "mk-draggable");
      setAttr(scope, viewport, "data-cursor", "Drag");
      scope.on(viewport, "pointerdown", (event) => {
        if (event.button !== 0) return;
        dragging = true;
        dragStart = event.clientX;
        dragOrigin = x;
        lastPointer = event.clientX;
        lastMoveTime = performance.now();
        throwVelocity = 0;
        viewport.classList.add("is-dragging");
        viewport.setPointerCapture(event.pointerId);
      });
      scope.on(viewport, "pointermove", (event) => {
        if (!dragging) return;
        // px per 60Hz frame, from elapsed time (the raw delta changes with the mouse's polling rate)
        const now = performance.now();
        const sample = ((event.clientX - lastPointer) / Math.max(now - lastMoveTime, 1)) * 16.67;
        throwVelocity += (sample - throwVelocity) * 0.35;
        lastPointer = event.clientX;
        lastMoveTime = now;
        x = dragOrigin + (event.clientX - dragStart);
      });
      const release = () => {
        if (!dragging) return;
        dragging = false;
        viewport.classList.remove("is-dragging");
        if (performance.now() - lastMoveTime > 90) throwVelocity = 0; // held still before letting go
        if (Math.abs(throwVelocity) > 1) direction = throwVelocity > 0 ? 1 : -1;
      };
      scope.on(viewport, "pointerup", release);
      scope.on(viewport, "pointercancel", release);
    });
  };

  /* -------------------------------------------------------------------
     Drag-to-scroll galleries with inertia (mouse only)
     ------------------------------------------------------------------- */
  const initDragScroll = () => {
    if (!fine) return;
    all(".lwa-project__gallery, [data-mk-drag]").forEach((gallery) => {
      addClass(scope, gallery, "mk-draggable");
      setAttr(scope, gallery, "data-cursor", "Drag");
      all<HTMLImageElement>("img", gallery).forEach((image) => (image.draggable = false));
      scope.on(gallery, "dragstart", (event) => event.preventDefault());

      // One owner for the scroll position: while the mouse is down it eases toward the pointer; on
      // release it keeps its speed and coasts to a stop. CSS scroll-snap is off for mouse galleries
      // (.mk-draggable) because snapping fought every scrollLeft write.
      let down = false;
      let moved = false;
      let coasting = false;
      let running = false;
      let startX = 0;
      let startScroll = 0;
      let target = 0;
      let position = 0;
      let velocity = 0; // px per second
      const limit = (value: number) => Math.max(0, Math.min(gallery.scrollWidth - gallery.clientWidth, value));
      const tick = (_time: number, deltaMs: number) => {
        const dt = Math.min(deltaMs || 16.7, 50) / 1000;
        if (down) {
          const next = position + (target - position) * (1 - Math.exp(-dt * 24));
          const instant = dt > 0 ? (next - position) / dt : 0;
          velocity += (instant - velocity) * (1 - Math.exp(-dt * 18));
          position = next;
        } else if (coasting) {
          position += velocity * dt;
          velocity *= Math.exp(-dt * 4.2);
          const bounded = limit(position);
          if (bounded !== position) {
            position = bounded;
            velocity = 0;
          }
          if (Math.abs(velocity) < 8) coasting = false;
        } else {
          stopTicker();
          return;
        }
        gallery.scrollLeft = position;
      };
      const startTicker = () => {
        if (running) return;
        running = true;
        gsap.ticker.add(tick);
      };
      const stopTicker = () => {
        if (!running) return;
        running = false;
        gsap.ticker.remove(tick);
      };
      scope.add(stopTicker);
      scope.on(gallery, "pointerdown", (event) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        down = true;
        moved = false;
        coasting = false;
        startX = event.clientX;
        startScroll = position = target = gallery.scrollLeft;
        velocity = 0;
        startTicker();
      });
      scope.on(window, "pointermove", (event) => {
        if (!down) return;
        const dx = event.clientX - startX;
        if (!moved && Math.abs(dx) > 4) {
          moved = true;
          gallery.classList.add("is-dragging");
        }
        if (moved) target = limit(startScroll - dx);
      });
      const release = () => {
        if (!down) return;
        down = false;
        gallery.classList.remove("is-dragging");
        coasting = moved && !reducedMotion() && Math.abs(velocity) > 40;
        if (!coasting) stopTicker();
      };
      scope.on(window, "pointerup", release);
      scope.on(window, "pointercancel", release);
      // A wheel or trackpad scroll takes over from any coasting.
      scope.on(gallery, "wheel", () => (coasting = false), { passive: true });
      scope.on(
        gallery,
        "click",
        (event) => {
          if (!moved) return;
          event.preventDefault();
          event.stopPropagation();
          moved = false;
        },
        true,
      );
    });
  };

  /* -------------------------------------------------------------------
     Copy email on click (fine pointers; mailto stays the fallback)
     ------------------------------------------------------------------- */
  let toast: HTMLElement | null = null;
  let toastTimer = 0;
  const showToast = (message: string) => {
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "mk-toast";
      toast.setAttribute("role", "status");
      insert(scope, body, toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast?.classList.remove("is-visible"), 2200);
  };
  scope.add(() => clearTimeout(toastTimer));
  const emailLinks = () => all<HTMLAnchorElement>("a[href^='mailto:']").filter((link) => /@/.test(link.textContent ?? ""));
  const initCopyEmail = () => {
    if (!fine || !navigator.clipboard) return;
    emailLinks().forEach((link) => {
      setAttr(scope, link, "data-cursor", "Copy");
      scope.on(link, "click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const address = (link.getAttribute("href") ?? "").replace(/^mailto:/i, "").split("?")[0];
        event.preventDefault();
        navigator.clipboard.writeText(address).then(
          () => {
            showToast(`Email copied — ${address}`);
            flashCursor("Copied");
          },
          () => (location.href = link.href),
        );
      });
    });
  };

  /* Hovering an email address dims everything else to 0.35. */
  const initEmailDim = () => {
    if (!fine) return;
    emailLinks().forEach((link) => {
      let others: HTMLElement[] | null = null;
      scope.on(link, "mouseenter", () => {
        others = all("main > *, body > footer > *, .cs-footer__main > *, .ll-footer__inner > *").filter(
          (node) => !node.contains(link) && !link.contains(node) && !node.querySelector(".cs-footer__main, .ll-footer__inner"),
        );
        gsap.to(others, { opacity: 0.35, duration: 0.3, overwrite: "auto" });
      });
      scope.on(link, "mouseleave", () => {
        if (others) gsap.to(others, { opacity: 1, duration: 0.3, overwrite: "auto", clearProps: "opacity" });
        others = null;
      });
    });
  };

  /* Spin on scroll (data-mk-spin). */
  const initSpin = () => {
    all("[data-mk-spin]").forEach((node) => {
      gsap.to(node, {
        rotation: parseFloat(node.getAttribute("data-mk-spin") ?? "") || 360,
        ease: "none",
        scrollTrigger: { trigger: node, start: "top bottom", end: "bottom top", scrub: 0.5 },
      });
    });
  };

  /* Opt-in (data-mk-stretch): a headline's words grow apart until they span the row as it scrolls into view. */
  const initStretch = () => {
    all("[data-mk-stretch]").forEach((heading) => {
      if (heading.hasAttribute("data-mk-stretched")) return;
      if (!heading.hasAttribute("data-mk-split")) split(scope, heading, "words");
      const words = all(".mk-word", heading).filter((word) => word.parentElement === heading);
      if (words.length < 2) return;
      setAttr(scope, heading, "data-mk-stretched", "");
      addClass(scope, heading, "mk-stretch");
      const moving = words.length >= 3 ? words : words.slice(0, -1);
      gsap.set(moving, { flexGrow: 0 });
      gsap.to(moving, {
        flexGrow: 1 / moving.length,
        ease: "none",
        scrollTrigger: {
          trigger: heading,
          start: "top bottom",
          // Finish within the page even when the headline sits near the very end.
          end: () => {
            const startAt = heading.getBoundingClientRect().top + scrollY - innerHeight;
            return Math.max(startAt + 1, Math.min(startAt + innerHeight * 0.6, ScrollTrigger.maxScroll(window)));
          },
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
    });
  };

  /* Opt-in (data-mk-snap): when scrolling stops with the section more than half in view, glide it to the top. */
  const initSnap = () => {
    const section = document.querySelector<HTMLElement>("[data-mk-snap]");
    if (!section) return;
    let timer = 0;
    let snapping = false;
    let disabled = false;
    const expoInOut = (t: number) => (t === 0 || t === 1 ? t : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2);
    scope.on(section, "click", (event) => {
      if ((event.target as Element).closest("a, button")) disabled = true;
    });
    scope.add(() => clearTimeout(timer));
    scope.on(
      window,
      "scroll",
      () => {
        if (snapping || disabled) return;
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          const rect = section.getBoundingClientRect();
          const visible = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
          if (rect.top < 2 || visible / section.offsetHeight <= 0.5) return;
          const target = Math.min(scrollY + rect.top, ScrollTrigger.maxScroll(window));
          if (target - scrollY < 2) return;
          snapping = true;
          const release = scope.timeout(() => (snapping = false), 2000);
          scrollTo(target, {
            duration: 1.5,
            easing: expoInOut,
            onComplete: () => {
              clearTimeout(release);
              snapping = false;
            },
          });
        }, 200);
      },
      { passive: true },
    );
  };

  /* 404: the title lines roll up out of their masks on hover. */
  const initErrorHover = () => {
    if (!page.error) return;
    const title = document.querySelector<HTMLElement>("main h1");
    if (!title) return;
    let busy = false;
    const roll = () => {
      if (busy) return;
      const inners = all(".mk-line-inner", title);
      if (!inners.length) return;
      busy = true;
      gsap.to(inners, {
        yPercent: -100,
        duration: 0.5,
        ease: "power2.inOut",
        stagger: 0.05,
        onComplete: () => {
          gsap.set(inners, { yPercent: 0 });
          busy = false;
        },
      });
    };
    scope.on(title, "pointerenter", roll);
    const back = document.querySelector<HTMLElement>("main a[href$='index.html'], main a[href='/'], main a[href='./']");
    if (back) scope.on(back, "pointerenter", roll);
  };

  /* -------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------- */
  try {
    initRolls();
    initHoverText();
    initCopyEmail();
    initEmailDim();
    initMenuTimeline();

    if (!page.deck) {
      intro = buildIntro();
      initCounters();
      initText(document.querySelector("main"));
      initText(document.querySelector("footer"));
      initMedia();
      initHeroScroll();
      initFooters();
      initSectionStripes();
      initRules();
      initGroupFades();
      initBlockReveals();
      initMarquees();
      initDragScroll();
      initSpin();
      initStretch();
      initSnap();
      initErrorHover();
    }

    // The page transition takes the first-paint `mk-arriving` class off once its own curtain is in
    // place (motionState.arriving). The page stays still while the curtain lifts: the intro waits
    // until the last band has cleared (motionState.cleared / the ll:page-cleared event).
    if (root.classList.contains("mk-preloading")) {
      runPreloader();
    } else if (root.classList.contains("mk-arriving") || motionState.arriving) {
      if (motionState.cleared) {
        scope.timeout(startIntro, 60); // the curtain was already gone by the time the kit started
      } else {
        // the reveal waits up to ~1.4s for the page to settle, then takes about 1s to lift
        const fallback = scope.timeout(startIntro, 4200);
        scope.on(
          window,
          "ll:page-cleared",
          () => {
            clearTimeout(fallback);
            scope.timeout(startIntro, 60);
          },
          { once: true },
        );
      }
    } else {
      startIntro();
    }

    // Lazy images and expanding panels change the page height after triggers were measured;
    // re-measure (debounced) whenever the document actually grows or shrinks.
    let lastHeight = root.scrollHeight;
    let refreshTimer = 0;
    scope.add(() => clearTimeout(refreshTimer));
    scope
      .observer(
        new ResizeObserver(() => {
          const height = root.scrollHeight;
          if (Math.abs(height - lastHeight) < 2) return;
          lastHeight = height;
          clearTimeout(refreshTimer);
          refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 180);
        }),
      )
      .observe(body);
    document.fonts?.ready.then(() => !scope.isDisposed && ScrollTrigger.refresh());
    if (document.readyState !== "complete") scope.on(window, "load", () => ScrollTrigger.refresh(), { once: true });
  } catch (error) {
    console.error("Motion kit failed; showing static content.", error);
    clearFirstPaintGuards();
    all(".ll-reveal").forEach((node) => node.classList.add("is-visible"));
    all("[data-mk-split] .mk-char, [data-mk-split] .mk-line-inner").forEach((node) => (node.style.transform = "none"));
  }

  // Set-up is done: the page transition waits for this before it lifts the curtain.
  booted();
  return { revealBlocks: () => scope.gsap(initBlockReveals) };
}
