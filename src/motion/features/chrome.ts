/**
 * The site chrome: header state and tagline, the menu panel, the clock, the contact dock previews,
 * pressed-state feedback, block reveals and the home showreel player.
 */
import { componentTiming, SCROLL } from "../constants";
import { addClass, all } from "../dom";
import { motionState, reducedMotion, scheduleFrame } from "../runtime";
import type { Scope } from "../scope";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusableIn(container: Element, extras: Array<Element | null> = []): HTMLElement[] {
  const elements = all(FOCUSABLE, container);
  extras.forEach((element) => {
    if (element instanceof HTMLElement && !elements.includes(element)) elements.push(element);
  });
  return elements.filter((element) => !element.matches(":disabled") && !element.closest("[aria-hidden='true'], [inert]") && element.getClientRects().length > 0);
}

/** Keeps Tab and Shift+Tab inside `elements`. */
export function trapFocus(event: KeyboardEvent, elements: HTMLElement[]): void {
  if (event.key !== "Tab" || !elements.length) return;
  const first = elements[0];
  const last = elements[elements.length - 1];
  const index = elements.indexOf(document.activeElement as HTMLElement);
  if (event.shiftKey && index <= 0) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (index === elements.length - 1 || index === -1)) {
    event.preventDefault();
    first.focus();
  }
}

/* Header tagline: the full wording is kept in data-ll-note-full; phones show a shorter form of the longest ones. */
const SHORT_NOTES: Record<string, string> = { "Start something worth building": "Start something" };
const phoneNotes = () => window.matchMedia("(max-width: 600px)");
const noteLabel = (text: string) => {
  if (!text || !phoneNotes().matches) return text;
  return SHORT_NOTES[text] ?? text.replace(/\s*\/\s*Case\s+\d+\s*$/i, "");
};
const getNoteText = (note: Element) => note.getAttribute("data-ll-note-full") || (note.textContent ?? "").trim();
function setNoteText(note: Element, text: string) {
  note.setAttribute("data-ll-note-full", text);
  const label = noteLabel(text);
  if (note.textContent === label) return;
  const only = note.childNodes.length === 1 ? note.firstChild : null;
  if (only?.nodeType === Node.TEXT_NODE) (only as Text).data = label;
  else note.textContent = label;
}

function initClock(scope: Scope) {
  const clocks = all("[data-ll-clock]");
  if (!clocks.length) return;
  let timer = 0;
  const pad = (value: number) => String(value).padStart(2, "0");
  const tick = () => {
    const now = new Date();
    const value = `${pad(now.getHours())} : ${pad(now.getMinutes())} : ${pad(now.getSeconds())}`;
    clocks.forEach((clock) => {
      clock.textContent = value;
      clock.setAttribute("datetime", now.toISOString());
    });
  };
  const start = () => {
    if (timer || document.hidden) return;
    tick();
    timer = window.setInterval(tick, 1000);
  };
  const stop = () => {
    clearInterval(timer);
    timer = 0;
  };
  scope.on(document, "visibilitychange", () => (document.hidden ? stop() : start()));
  scope.add(stop);
  start();
}

function initViewportState(scope: Scope) {
  const header = document.querySelector("[data-ll-header]");
  const note = document.querySelector<HTMLElement>("[data-ll-nav-note]");
  const sections = all("[data-ll-section-note]");
  if (!header && (!note || !sections.length)) return;
  const keepProjectNote = note?.hasAttribute("data-ll-note-static") ?? false;

  // Section tops are cached and re-measured only on resize/height changes, so the scroll handler
  // never forces a layout read right after GSAP writes transforms.
  let tops: number[] = [];
  const measure = () => {
    tops = sections.map((section) => {
      // A section that is not shown at this screen size (display: none) never takes the note.
      const rect = section.getBoundingClientRect();
      return rect.width || rect.height ? rect.top + scrollY : Infinity;
    });
  };
  // Before any section reaches the threshold, the header keeps the page's own note (on Privacy the
  // footer is the only section with a note, and it should not take over from the top).
  const pageNote = note ? getNoteText(note) : "";
  const updateNote = () => {
    if (!note || keepProjectNote || !sections.length) return;
    let active: Element | null = null;
    const threshold = scrollY + innerHeight * SCROLL.NAV_NOTE_THRESHOLD;
    sections.forEach((section, index) => {
      if (tops[index] <= threshold) active = section;
    });
    const next = active ? (active as Element).getAttribute("data-ll-section-note") : pageNote;
    if (!next || getNoteText(note) === next) return;
    setNoteText(note, next);
    if (!reducedMotion() && typeof note.animate === "function") {
      const { duration, easing } = componentTiming();
      note.animate([{ opacity: 0, transform: "translate3d(0, 5px, 0)" }, { opacity: 1, transform: "translate3d(0, 0, 0)" }], { duration, easing });
    }
  };
  const update = () => {
    header?.classList.toggle("is-scrolled", scrollY > 24);
    updateNote();
  };
  const requestUpdate = () => scheduleFrame("viewport-state", update);

  measure();
  let measureTimer = 0;
  scope.add(() => clearTimeout(measureTimer));
  scope
    .observer(
      new ResizeObserver(() => {
        clearTimeout(measureTimer);
        measureTimer = window.setTimeout(() => {
          measure();
          updateNote();
        }, 150);
      }),
    )
    .observe(document.body);
  if (document.readyState !== "complete") scope.on(window, "load", measure, { once: true });
  update();
  scope.on(window, "scroll", requestUpdate, { passive: true });
  scope.on(
    window,
    "resize",
    () => {
      measure();
      requestUpdate();
    },
    { passive: true },
  );
  scope.add(() => header?.classList.remove("is-scrolled"));
}

function initMenu(scope: Scope) {
  const toggle = document.querySelector<HTMLElement>("[data-ll-menu-toggle]");
  const menu = document.querySelector<HTMLElement>("[data-ll-mobile-menu]");
  if (!toggle || !menu) return;
  const label = document.querySelector("[data-ll-menu-label]");
  const submenuToggle = document.querySelector<HTMLElement>("[data-ll-submenu-toggle]");
  const submenu = document.querySelector<HTMLElement>("[data-ll-submenu]");
  const menuReel = document.querySelector("[data-ll-menu-reel]");
  const menuReelVideo = document.querySelector<HTMLVideoElement>("[data-ll-menu-reel-video]");
  const note = document.querySelector("[data-ll-nav-note]");
  const main = document.querySelector("main");
  const contactDock = document.querySelector<HTMLElement>(".ll-contact-dock, [data-ll-inquiries]");
  let lastFocused: Element | null = null;
  let previousNote = "";

  const setSubmenu = (open: boolean) => {
    if (!submenuToggle || !submenu) return;
    submenuToggle.setAttribute("aria-expanded", String(open));
    submenu.classList.toggle("is-open", open);
    submenu.setAttribute("aria-hidden", String(!open));
    submenu.inert = !open;
  };

  const setOpen = (open: boolean, restoreFocus: boolean) => {
    if (open) lastFocused = document.activeElement;
    document.body.classList.toggle("ll-menu-open", open);
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menu.inert = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    if (label) label.textContent = open ? "Close" : "Menu";
    if (note) {
      if (open) {
        previousNote = getNoteText(note);
        setNoteText(note, "Cases with teeth");
      } else if (previousNote) {
        setNoteText(note, previousNote);
      }
    }
    if (main) main.inert = open;
    if (contactDock) contactDock.inert = open;
    if (!open) setSubmenu(false);
    if (menuReelVideo) {
      if (open && window.matchMedia("(min-width: 821px)").matches) menuReelVideo.play().catch(() => {});
      else menuReelVideo.pause();
    }
    if (!open && restoreFocus && lastFocused instanceof HTMLElement) lastFocused.focus();
    if (open) menu.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });
  };

  scope.on(toggle, "click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true", false));
  if (submenuToggle && submenu) {
    scope.on(submenuToggle, "click", (event) => {
      event.preventDefault();
      setSubmenu(submenuToggle.getAttribute("aria-expanded") !== "true");
    });
  }
  all("a", menu).forEach((link) => scope.on(link, "click", () => setOpen(false, false)));
  scope.on(document, "keydown", (event) => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setOpen(false, true);
      return;
    }
    if (isOpen) trapFocus(event, focusableIn(menu, [menuReel]));
  });
  scope.on(
    window,
    "resize",
    () => {
      if (innerWidth > 820 && toggle.getAttribute("aria-expanded") === "true") setOpen(false, false);
    },
    { passive: true },
  );
  menu.inert = true;
  setSubmenu(false);
  scope.add(() => {
    if (toggle.getAttribute("aria-expanded") === "true") setOpen(false, false);
  });
}

function initDockPreviews(scope: Scope) {
  const docks = all(".ll-contact-dock");
  if (!docks.length) return;
  const previewOf = (toggle: Element) => {
    const id = toggle.getAttribute("aria-controls");
    return id ? document.getElementById(id) : null;
  };
  const setToggleOpen = (dock: HTMLElement, toggle: HTMLElement, open: boolean) => {
    const preview = previewOf(toggle);
    if (!preview) return;
    if (open) {
      all("[data-ll-dock-toggle]", dock).forEach((other) => {
        if (other !== toggle && other.getAttribute("aria-expanded") === "true") setToggleOpen(dock, other, false);
      });
    }
    toggle.setAttribute("aria-expanded", String(open));
    preview.setAttribute("aria-hidden", String(!open));
    preview.tabIndex = open ? 0 : -1;
    const state = toggle.querySelector("[data-ll-dock-state]");
    if (state) state.textContent = open ? "( − )" : "( + )";
    toggle.closest("[data-ll-dock-group], .ll-contact-dock__studio")?.classList.toggle("is-preview-open", open);
    dock.classList.toggle("is-preview-open", Boolean(dock.querySelector('[data-ll-dock-toggle][aria-expanded="true"]')));
  };
  const closeDock = (dock: HTMLElement) => all("[data-ll-dock-toggle]", dock).forEach((toggle) => setToggleOpen(dock, toggle, false));

  docks.forEach((dock) => {
    all("[data-ll-dock-toggle]", dock).forEach((toggle) => {
      scope.on(toggle, "click", () => setToggleOpen(dock, toggle, toggle.getAttribute("aria-expanded") !== "true"));
    });
  });
  scope.on(document, "pointerdown", (event) => {
    docks.forEach((dock) => {
      if (dock.classList.contains("is-preview-open") && !dock.contains(event.target as Node)) closeDock(dock);
    });
  });
  scope.on(document, "keydown", (event) => {
    if (event.key !== "Escape") return;
    docks.forEach((dock) => {
      if (!dock.classList.contains("is-preview-open")) return;
      const toggle = dock.querySelector<HTMLElement>('[data-ll-dock-toggle][aria-expanded="true"]');
      closeDock(dock);
      toggle?.focus();
    });
  });
}

function initControlFeedback(scope: Scope) {
  const selector =
    ".ll-service-links a, .ll-action-link, .ll-footer__actions a, .ll-services-contact-card, .ll-theme-toggle, .cs-back, .cs-jump, .cs-footer__actions a, .cs-footer__contact-card, .lwa-footer__contact .ll-button";
  all(selector).forEach((control) => {
    addClass(scope, control, "ll-tactile-control");
    const release = () => control.classList.remove("is-pressed");
    scope.on(control, "pointerdown", () => control.classList.add("is-pressed"));
    scope.on(control, "pointerup", release);
    scope.on(control, "pointercancel", release);
    scope.on(control, "pointerleave", release);
  });
}

function initReveals(scope: Scope, revealBlocks: () => void) {
  [".ll-services-columns", ".cs-related__head", ".cs-related-list", ".cs-footer__main", ".cs-footer__bottom"].forEach((selector) => {
    all(selector).forEach((group) => {
      Array.from(group.children).forEach((node, index) => {
        if (!(node instanceof HTMLElement)) return;
        addClass(scope, node, "ll-reveal");
        node.style.setProperty("--ll-reveal-delay", `${Math.min(index * 50, 180)}ms`);
        scope.add(() => node.style.removeProperty("--ll-reveal-delay"));
      });
    });
  });
  all("body:has(main[data-page~='ll-site-footer-page']) .ll-footer .ll-reveal").forEach((node) => node.classList.add("is-visible"));

  if (motionState.active) {
    revealBlocks();
    return;
  }
  // Reduced motion: everything that would have revealed is simply shown.
  if (document.querySelector("main[data-page~='case-study']")) return;
  const visible = (node: Element) => node.getClientRects().length > 0;
  all(".ll-reveal")
    .filter((node) => !node.closest("footer") && node.getAttribute("data-home-reveal") === null && visible(node))
    .forEach((node) => node.classList.add("is-visible"));
  all(
    'main > section:not([aria-hidden="true"]):not([inert]):not([data-ll-home-hero]):not([data-ll-hero-showreel]):not([data-no-scroll-reveal]):not(.ll-work):not(.ll-client-strip)',
  )
    .filter((section) => !section.querySelector(".ll-reveal") && visible(section))
    .forEach((section) => section.classList.add("is-visible"));
}

function initHeroShowreel(scope: Scope) {
  const opener = document.querySelector<HTMLElement>("[data-ll-hero-open]");
  const modal = document.querySelector<HTMLElement>("[data-ll-hero-showreel]");
  const video = document.querySelector<HTMLVideoElement>("[data-ll-hero-showreel-video]");
  if (!opener || !modal || !video) return;
  const closeButton = modal.querySelector<HTMLElement>("[data-ll-hero-close]");
  const playButton = modal.querySelector<HTMLElement>("[data-ll-hero-play]");
  const muteButton = modal.querySelector<HTMLElement>("[data-ll-hero-mute]");
  const seek = modal.querySelector<HTMLInputElement>("[data-ll-hero-seek]");
  const progress = modal.querySelector<HTMLElement>("[data-ll-hero-progress]");
  const current = modal.querySelector("[data-ll-hero-current]");
  const duration = modal.querySelector("[data-ll-hero-duration]");
  const backgroundVideo = opener.querySelector<HTMLVideoElement>("[data-ll-hero-video]");
  let lastFocused: Element | null = null;
  let inertState: Array<{ element: HTMLElement; wasInert: boolean }> = [];
  const reduced = reducedMotion();

  const formatTime = (value: number) => (Number.isFinite(value) ? `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}` : "0:00");
  const sync = () => {
    const ratio = video.duration ? video.currentTime / video.duration : 0;
    if (seek) seek.value = String(Math.round(ratio * 1000));
    if (progress) progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (current) current.textContent = formatTime(video.currentTime);
    if (duration) duration.textContent = formatTime(video.duration);
    if (playButton) playButton.textContent = video.paused ? "Play" : "Pause";
    if (muteButton) muteButton.textContent = video.muted ? "Unmute" : "Mute";
  };
  const togglePlay = () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
    sync();
  };
  const open = () => {
    lastFocused = document.activeElement;
    inertState = all("header, .ll-contact-dock, main > :not([data-ll-hero-showreel])").map((element) => {
      const wasInert = element.inert;
      element.inert = true;
      return { element, wasInert };
    });
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    modal.inert = false;
    document.body.classList.add("ll-showreel-open");
    backgroundVideo?.pause();
    video.currentTime = 0;
    video.muted = false;
    if (!reduced) {
      video.play().catch((error: Error) => {
        if (error.name === "AbortError") return;
        console.warn("The showreel could not be played.", error);
        video.muted = true;
        video.play().catch((fallbackError) => console.warn("The muted showreel could not be played.", fallbackError));
      });
    }
    closeButton?.focus({ preventScroll: true });
    sync();
  };
  const close = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    modal.inert = true;
    document.body.classList.remove("ll-showreel-open");
    video.pause();
    inertState.forEach((state) => (state.element.inert = state.wasInert));
    inertState = [];
    if (backgroundVideo && !reduced && backgroundVideo.dataset.userPaused !== "true" && !document.hidden) backgroundVideo.play().catch(() => {});
    if (lastFocused instanceof HTMLElement) lastFocused.focus({ preventScroll: true });
  };

  scope.on(opener, "click", open);
  if (closeButton) scope.on(closeButton, "click", close);
  if (playButton) scope.on(playButton, "click", togglePlay);
  if (muteButton)
    scope.on(muteButton, "click", () => {
      video.muted = !video.muted;
      sync();
    });
  scope.on(video, "click", togglePlay);
  if (seek)
    scope.on(seek, "input", () => {
      if (video.duration) video.currentTime = (Number(seek.value) / 1000) * video.duration;
      sync();
    });
  for (const type of ["timeupdate", "loadedmetadata", "play", "pause", "ended"]) scope.on(video, type, sync);
  scope.on(document, "keydown", (event) => {
    const isOpen = modal.classList.contains("is-open");
    if (!isOpen) return;
    if (event.key === "Escape") close();
    if (event.key === "Tab") trapFocus(event, focusableIn(modal));
    if (event.code === "Space" && document.activeElement !== seek && !(event.target as Element | null)?.closest("button, input, select, textarea, a, [contenteditable='true']")) {
      event.preventDefault();
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    }
  });
  scope.add(() => {
    if (modal.classList.contains("is-open")) close();
  });
}

/* Phones show the header tagline at one fixed size, so the longest taglines get a shorter phone wording. */
function initNoteLabels(scope: Scope) {
  const note = document.querySelector("[data-ll-nav-note]");
  if (!note) return;
  setNoteText(note, getNoteText(note));
  scope.media(phoneNotes(), () => setNoteText(note, getNoteText(note)));
}

export function setupSiteChrome(scope: Scope, revealBlocks: () => void): void {
  if (!document.querySelector("[data-ll-menu-toggle]")) return;
  scope.frame(() => scope.frame(() => document.body.classList.add("ll-ui-ready")));
  scope.add(() => document.body.classList.remove("ll-ui-ready"));
  initClock(scope);
  initViewportState(scope);
  initMenu(scope);
  initNoteLabels(scope);
  initDockPreviews(scope);
  initControlFeedback(scope);
  initReveals(scope, revealBlocks);
  initHeroShowreel(scope);
}
