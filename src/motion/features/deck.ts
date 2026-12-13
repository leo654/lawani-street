/**
 * The résumé deck: chapters, slide navigation (keys, wheel, swipe, rail), the services shop, sharing,
 * the world clock, and talking to the overlay when it runs inside the site's résumé frame.
 */
import { componentTiming } from "../constants";
import { all } from "../dom";
import { gsap } from "../gsap";
import { navigateTo as navigatePage, reducedMotion } from "../runtime";
import type { Scope } from "../scope";

const pressable = (scope: Scope, control: HTMLElement) => {
  const release = () => control.classList.remove("is-pressed");
  scope.on(control, "pointerdown", () => control.classList.add("is-pressed"));
  scope.on(control, "pointerup", release);
  scope.on(control, "pointercancel", release);
  scope.on(control, "pointerleave", release);
};

function setupServiceShop(scope: Scope, deck: HTMLElement) {
  const shop = deck.querySelector("[data-service-shop]");
  if (!shop) return;
  const tabs = all("[data-service-tab]", shop);
  const panels = all("[data-service-panel]", shop);
  const dots = all("[data-service-dot]", shop);
  const previous = all("[data-service-previous]", shop);
  const next = all("[data-service-next]", shop);
  const currents = all("[data-service-current]", shop);
  const positions = all("[data-service-position]", shop);
  const names = all("[data-service-current-name]", shop);
  if (!tabs.length || tabs.length !== panels.length) return;
  let selected = 0;

  const select = (index: number, focusTab: boolean) => {
    selected = (index + panels.length) % panels.length;
    const name = tabs[selected].getAttribute("data-service-name") || (tabs[selected].textContent ?? "").trim();
    const position = String(selected + 1).padStart(2, "0");
    tabs.forEach((tab, i) => {
      tab.classList.toggle("is-active", i === selected);
      tab.setAttribute("aria-selected", String(i === selected));
      tab.tabIndex = i === selected ? 0 : -1;
    });
    panels.forEach((panel, i) => {
      const active = i === selected;
      panel.classList.toggle("is-active", active);
      panel.inert = !active;
      if (!active) return panel.setAttribute("hidden", "");
      panel.removeAttribute("hidden");
      if (!reducedMotion() && typeof panel.animate === "function") {
        const { duration, easing } = componentTiming();
        const entrance = panel.animate([{ opacity: 0, transform: "translate3d(0, 10px, 0)" }, { opacity: 1, transform: "translate3d(0, 0, 0)" }], { duration, easing });
        entrance.onfinish = () => entrance.cancel();
      }
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === selected);
      if (i === selected) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    currents.forEach((output) => (output.textContent = `${position} / ${String(panels.length).padStart(2, "0")}`));
    positions.forEach((output) => (output.textContent = position));
    names.forEach((label) => (label.textContent = name));
    if (focusTab) tabs[selected].focus();
  };

  tabs.forEach((tab, index) => {
    scope.on(tab, "click", () => select(index, false));
    scope.on(tab, "keydown", (event) => {
      const target =
        event.key === "ArrowDown" || event.key === "ArrowRight"
          ? selected + 1
          : event.key === "ArrowUp" || event.key === "ArrowLeft"
            ? selected - 1
            : event.key === "Home"
              ? 0
              : event.key === "End"
                ? tabs.length - 1
                : null;
      if (target === null) return;
      event.preventDefault();
      event.stopPropagation();
      select(target, true);
    });
  });
  dots.forEach((dot, index) => scope.on(dot, "click", () => select(index, false)));
  previous.forEach((button) => scope.on(button, "click", () => select(selected - 1, false)));
  next.forEach((button) => scope.on(button, "click", () => select(selected + 1, false)));

  // "Add to brief" carries the chosen engagement to the contact form.
  panels.forEach((panel) => {
    const engagement = panel.querySelector<HTMLSelectElement>("[data-service-engagement]");
    const brief = panel.querySelector("[data-service-brief]");
    if (!engagement || !brief) return;
    const update = () => {
      const option = engagement.options[engagement.selectedIndex];
      if (!option) return;
      const params = new URLSearchParams();
      params.set("reason", option.getAttribute("data-reason") || "Something else");
      params.set("brief", (option.textContent ?? "").trim());
      brief.setAttribute("href", `contact?${params}`);
    };
    scope.on(engagement, "change", update);
    update();
  });
  [...tabs, ...dots, ...previous, ...next].forEach((control) => pressable(scope, control));
  select(0, false);
}

function setupCultureSharing(scope: Scope, deck: HTMLElement) {
  const board = deck.querySelector(".ll-culture-board");
  if (!board) return;
  const status = board.querySelector("[data-culture-share-status]");
  const say = (message: string) => status && (status.textContent = message);
  all("[data-culture-share]", board).forEach((button) =>
    scope.on(button, "click", () => {
      const url = new URL(button.getAttribute("data-culture-share") ?? "", location.href).href;
      const name = (button.getAttribute("aria-label") ?? "").replace(/^Share\s+/, "");
      if (typeof navigator.share === "function") {
        navigator.share({ title: `${name} — Lawani St`, url }).catch((error: Error) => error.name !== "AbortError" && say("Could not share this project."));
        return;
      }
      if (!navigator.clipboard?.writeText) return say("Sharing is unavailable. Open the project link instead.");
      navigator.clipboard.writeText(url).then(
        () => say(`${name} link copied.`),
        () => say("Could not copy the project link."),
      );
    }),
  );
}

function setupWorldClock(scope: Scope, deck: HTMLElement) {
  const clock = deck.querySelector("[data-world-clock]");
  if (!clock) return;
  const formatButtons = all("[data-clock-format]", clock);
  const main = clock.querySelector<HTMLElement>("[data-clock-main]")!;
  const date = clock.querySelector<HTMLElement>("[data-clock-date]")!;
  const cities = all("[data-clock-city]", clock);
  let hours: "24" | "12" = "24";
  const londonDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const formatFor = (zone: string) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: hours === "24" ? "h23" : "h12" });
  const update = (now: Date) => {
    const london = formatFor("Europe/London").format(now);
    main.textContent = london;
    main.setAttribute("aria-label", `Current time in London: ${london}`);
    date.textContent = londonDate.format(now);
    cities.forEach((city) => {
      const zone = city.getAttribute("data-time-zone") ?? "UTC";
      const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", hourCycle: "h23" }).formatToParts(now).find((part) => part.type === "hour")?.value ?? 12);
      const daytime = hour >= 6 && hour < 18;
      let offset = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(now).find((part) => part.type === "timeZoneName")?.value.replace(/^GMT/, "UTC") ?? "Local time";
      if (offset === "UTC") offset = "UTC+0";
      city.querySelector("[data-clock-time]")!.textContent = formatFor(zone).format(now);
      city.querySelector("[data-clock-offset]")!.textContent = offset;
      city.querySelector("[data-clock-icon]")!.textContent = daytime ? "☀" : "☾";
      city.querySelector("[data-clock-period]")!.textContent = daytime ? "Day" : "Night";
    });
  };
  formatButtons.forEach((button) =>
    scope.on(button, "click", () => {
      hours = button.getAttribute("data-clock-format") === "12" ? "12" : "24";
      formatButtons.forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
      update(new Date());
    }),
  );
  update(new Date());
  scope.interval(() => update(new Date()), 1000);
}

export function setupDeck(scope: Scope): void {
  const deck = document.querySelector<HTMLElement>("[data-deck]");
  if (!deck) return;
  const menuButton = deck.querySelector<HTMLElement>("[data-deck-menu]");
  const menuLabel = deck.querySelector("[data-deck-menu-label]");
  const rail = deck.querySelector<HTMLElement>("[data-deck-rail]");
  const chapterNav = deck.querySelector<HTMLElement>(".ll-deck__chapters");
  const stage = deck.querySelector<HTMLElement>(".ll-deck__stage");
  const viewport = deck.querySelector<HTMLElement>(".ll-deck__slides");
  const closeButton = deck.querySelector<HTMLAnchorElement>(".ll-deck__close");
  const chapterButtons = all("[data-deck-target]", deck);
  const slides = all("[data-deck-slide]", deck);
  const currentLabels = all("[data-deck-current]", deck);
  const totalLabels = all("[data-deck-total]", deck);
  const previousButton = deck.querySelector<HTMLButtonElement>("[data-deck-prev]");
  const nextButton = deck.querySelector<HTMLButtonElement>("[data-deck-next]");
  if (!menuButton || !menuLabel || !rail || !chapterNav || !stage || !viewport || !slides.length) return;

  const desktopRail = window.matchMedia("(min-width: 761px) and (hover: hover) and (pointer: fine)");
  const horizontalDeck = window.matchMedia("(max-width: 980px), (hover: none) and (pointer: coarse) and (max-height: 560px)");
  const persistentMobileRail = window.matchMedia("(max-width: 760px), (hover: none) and (pointer: coarse) and (max-height: 560px)");
  const embedded = window.self !== window.top || new URLSearchParams(location.search).get("embedded") === "1";
  let overlayActive = !embedded;
  let activeIndex = 0;
  let closing = false;
  let scrollFrame = 0;
  let scrollSettleTimer = 0;
  let slideTween: gsap.core.Tween | null = null;

  const clamp = (index: number) => Math.max(0, Math.min(slides.length - 1, index));
  const slideDurationSeconds = () => {
    const value = getComputedStyle(document.documentElement).getPropertyValue("--motion-slide-duration").trim();
    const amount = Number.parseFloat(value);
    if (!Number.isFinite(amount) || amount <= 0) return 0.58;
    return value.endsWith("ms") ? amount / 1000 : amount;
  };
  const positionFor = (slide: HTMLElement) => (horizontalDeck.matches ? slide.offsetLeft : slide.offsetTop);
  const setPosition = (position: number) => (horizontalDeck.matches ? (viewport.scrollLeft = position) : (viewport.scrollTop = position));
  const nearestSlide = (position: number) => {
    let nearest = 0;
    let distance = Infinity;
    slides.forEach((slide, index) => {
      const d = Math.abs(slide.offsetLeft - position);
      if (d < distance) {
        distance = d;
        nearest = index;
      }
    });
    return nearest;
  };
  const setHash = () => history.replaceState(history.state, "", `#${slides[activeIndex].id}`);

  const setMenu = (open: boolean, focusActive: boolean) => {
    const keepChapters = persistentMobileRail.matches;
    deck.classList.toggle("is-rail-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuLabel.textContent = open ? "Close chapters" : "Open chapters";
    chapterNav.setAttribute("aria-hidden", String(!open && !keepChapters));
    chapterNav.inert = !open && !keepChapters;
    if (open && focusActive) scope.timeout(() => chapterButtons[activeIndex].focus(), reducedMotion() ? 0 : 260);
  };

  const syncMedia = () =>
    slides.forEach((slide, index) =>
      all<HTMLVideoElement>("video", slide).forEach((video) => {
        if (index === activeIndex && !closing && overlayActive && document.visibilityState !== "hidden") video.play()?.catch(() => {});
        else video.pause();
      }),
    );

  const setActiveVisuals = (index: number) => {
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.setAttribute("tabindex", "-1");
      slide.inert = !active;
      if (active) all<HTMLImageElement>("[data-deck-load-images] img[loading='lazy']", slide).forEach((image) => (image.loading = "eager"));
    });
    chapterButtons.forEach((button, i) => {
      button.classList.toggle("is-active", i === index);
      if (i === index) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    if (persistentMobileRail.matches && chapterButtons[index]) {
      const chapter = chapterButtons[index];
      chapterNav.scrollTo({ left: Math.max(0, chapter.offsetLeft - (chapterNav.clientWidth - chapter.offsetWidth) / 2), behavior: "auto" });
    }
    currentLabels.forEach((label) => (label.textContent = String(index + 1).padStart(2, "0")));
    totalLabels.forEach((label) => (label.textContent = String(slides.length).padStart(2, "0")));
    if (previousButton) previousButton.disabled = index === 0;
    if (nextButton) nextButton.disabled = index === slides.length - 1;
    deck.classList.toggle("is-dark-chapter", slides[index].matches(".ll-deck-slide--vibe"));
    deck.classList.toggle("is-contact-chapter", slides[index].matches(".ll-deck-slide--contact"));
    // The corner buttons take the résumé's orange paper while it is open (deck-finish.css).
    deck.classList.toggle("is-resume-chapter", slides[index].matches(".ll-deck-slide--resume"));
  };

  const cancelNavigation = () => {
    cancelAnimationFrame(scrollFrame);
    clearTimeout(scrollSettleTimer);
    scrollFrame = 0;
    scrollSettleTimer = 0;
    slideTween?.kill();
    slideTween = null;
  };
  scope.add(cancelNavigation);

  // On phones the deck uses native horizontal snap; settling from its scroll position keeps chapter
  // state, media and the address in step after a swipe.
  const syncFromScroll = () => {
    scrollSettleTimer = 0;
    if (!horizontalDeck.matches || closing) return;
    const index = nearestSlide(viewport.scrollLeft);
    if (index === activeIndex) return;
    activeIndex = index;
    setActiveVisuals(activeIndex);
    syncMedia();
    setHash();
  };
  const queueScrollSync = () => {
    if (!horizontalDeck.matches || closing || scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      clearTimeout(scrollSettleTimer);
      scrollSettleTimer = window.setTimeout(syncFromScroll, 110);
    });
  };

  const slideTo = (index: number, focusSlide: boolean) => {
    cancelNavigation();
    const position = positionFor(slides[index]);
    if (reducedMotion()) setPosition(position);
    else {
      slideTween = gsap.to(viewport, {
        [horizontalDeck.matches ? "scrollLeft" : "scrollTop"]: position,
        duration: slideDurationSeconds(),
        ease: "power2.inOut",
        overwrite: "auto",
        onComplete: () => (slideTween = null),
      });
    }
    if (focusSlide) slides[index].focus({ preventScroll: true });
  };
  const goTo = (target: number, options: { force?: boolean; focusSlide?: boolean; closeMenu?: boolean } = {}) => {
    const index = clamp(target);
    if (index === activeIndex && !options.force) return;
    activeIndex = index;
    setActiveVisuals(activeIndex);
    syncMedia();
    setHash();
    slideTo(activeIndex, Boolean(options.focusSlide));
    if (options.closeMenu && !desktopRail.matches) setMenu(false, false);
  };
  const move = (direction: number, focusSlide = false) => {
    const target = clamp(activeIndex + direction);
    if (target !== activeIndex) goTo(target, { focusSlide });
  };

  const closeDeck = (event?: Event) => {
    event?.preventDefault();
    if (closing) return;
    if (embedded) {
      window.parent.postMessage({ type: "lawani:pitchdeck-close" }, location.origin);
      return;
    }
    closing = true;
    cancelNavigation();
    syncMedia();
    navigatePage(closeButton ? closeButton.href.split("#")[0] : "./");
  };

  setupServiceShop(scope, deck);
  setupCultureSharing(scope, deck);
  setupWorldClock(scope, deck);

  scope.on(menuButton, "click", () => setMenu(!deck.classList.contains("is-rail-open"), false));
  scope.on(rail, "mouseleave", () => desktopRail.matches && setMenu(false, false));
  chapterButtons.forEach((button) => {
    scope.on(button, "click", () => goTo(Number(button.getAttribute("data-deck-target")), { closeMenu: true }));
    pressable(scope, button);
  });
  all(".ll-deck-contact a, .ll-deck__close, .ll-deck__mobile-controls button, .ll-deck__menu-toggle", deck).forEach((control) => pressable(scope, control));
  scope.on(stage, "pointerdown", (event) => {
    if (deck.classList.contains("is-rail-open") && !chapterNav.contains(event.target as Node)) setMenu(false, false);
  });
  if (previousButton) scope.on(previousButton, "click", () => move(-1));
  if (nextButton) scope.on(nextButton, "click", () => move(1));
  if (closeButton) scope.on(closeButton, "click", closeDeck);

  // Inside the site's résumé frame, links leave through the overlay (which closes, then navigates).
  if (embedded) {
    scope.on(deck, "click", (event) => {
      const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link === closeButton || link.target === "_blank" || link.hasAttribute("download")) return;
      const raw = link.getAttribute("href");
      if (!raw || raw.startsWith("#") || /^(?:mailto|tel|javascript):/i.test(raw)) return;
      let destination: URL;
      try {
        destination = new URL(link.href, location.href);
      } catch {
        return;
      }
      if (destination.origin !== location.origin) return;
      event.preventDefault();
      window.parent.postMessage({ type: "lawani:pitchdeck-navigate", href: destination.href }, location.origin);
    });
  }

  /*
   * One wheel or trackpad gesture moves the deck exactly one slide. A trackpad flick keeps sending
   * decaying wheel events for a second or more, so once a slide has changed the rest of that gesture is
   * ignored until the slide has landed and the gesture has really ended: the stream went quiet, the
   * direction reversed, or a fresh, harder push arrived on top of the tail.
   */
  const WHEEL_THRESHOLD = 60;
  const WHEEL_QUIET = 160;
  const wheel = { total: 0, direction: 0, timer: 0, lastAt: 0, lastDirection: 0, recent: [] as number[], locked: false, lockedUntil: 0 };
  scope.add(() => clearTimeout(wheel.timer));
  const wheelDelta = (event: WheelEvent) => (event.deltaMode === 1 ? event.deltaY * 40 : event.deltaMode === 2 ? event.deltaY * viewport.clientHeight : event.deltaY);
  scope.on(
    viewport,
    "wheel",
    (event) => {
      if (closing) return;
      if (horizontalDeck.matches) return cancelNavigation();
      event.preventDefault();
      const now = performance.now();
      const delta = wheelDelta(event);
      const size = Math.abs(delta);
      const direction = Math.sign(delta);
      const quiet = now - wheel.lastAt > WHEEL_QUIET;
      const previousDirection = wheel.lastDirection;
      // Sideways swipes and empty events carry no intent to change slide.
      if (!direction || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (quiet) wheel.recent.length = 0;
      const floor = wheel.recent.length ? Math.min(...wheel.recent) : 0;
      wheel.recent.push(size);
      if (wheel.recent.length > 4) wheel.recent.shift();
      wheel.lastAt = now;
      wheel.lastDirection = direction;
      if (wheel.locked) {
        // The fading tail of a flick only ever gets smaller. Once the slide has landed, a pause, a
        // reversal or any clear rise in speed is a new gesture.
        const settled = now >= wheel.lockedUntil;
        const fresh = settled && (quiet || (direction !== previousDirection && size >= 8) || (size >= 12 && size > floor * 1.4 + 6));
        if (!fresh) return;
        wheel.locked = false;
        wheel.total = 0;
      }
      if (direction !== wheel.direction) {
        wheel.direction = direction;
        wheel.total = 0;
      }
      wheel.total += delta;
      clearTimeout(wheel.timer);
      wheel.timer = window.setTimeout(() => (wheel.total = 0), WHEEL_QUIET);
      if (Math.abs(wheel.total) < WHEEL_THRESHOLD) return;
      wheel.total = 0;
      const before = activeIndex;
      move(direction);
      if (activeIndex !== before) {
        wheel.locked = true;
        wheel.lockedUntil = now + (reducedMotion() ? 300 : slideDurationSeconds() * 1000 + 140);
      }
    },
    { passive: false },
  );
  scope.on(viewport, "scroll", queueScrollSync, { passive: true });
  // Let a desktop transition finish if the pointer lands on the slide; cancelling the scroll tween
  // midway leaves the newly active page stranded between two slides. Touch users can still take over.
  scope.on(viewport, "pointerdown", () => horizontalDeck.matches && cancelNavigation(), { passive: true });
  scope.on(document, "visibilitychange", syncMedia);

  scope.on(document, "keydown", (event) => {
    const active = document.activeElement as HTMLElement | null;
    const tag = active?.tagName;
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || active?.isContentEditable) return;
    // A held key repeats quickly; it should move one slide, not run through the deck.
    if (["ArrowRight", "ArrowDown", "PageDown"].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) move(1, true);
    } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) move(-1, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0, { focusSlide: true });
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(slides.length - 1, { focusSlide: true });
    } else if (event.key === "Escape") {
      if (deck.classList.contains("is-rail-open")) {
        setMenu(false, false);
        menuButton.focus();
      } else closeDeck(event);
    } else if (event.key.toLowerCase() === "m") {
      setMenu(!deck.classList.contains("is-rail-open"), true);
    }
  });

  let resizeFrame = 0;
  scope.add(() => cancelAnimationFrame(resizeFrame));
  scope.on(
    window,
    "resize",
    () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        cancelNavigation();
        setMenu(false, false);
        setPosition(positionFor(slides[activeIndex]));
      });
    },
    { passive: true },
  );
  scope.on(window, "hashchange", () => {
    const index = slides.findIndex((slide) => location.hash === `#${slide.id}`);
    if (index >= 0 && index !== activeIndex) goTo(index, { focusSlide: true });
  });

  if (embedded) {
    scope.on(window, "message", (event: MessageEvent) => {
      if (event.source !== window.parent || !event.data) return;
      if (event.origin !== location.origin && event.origin !== "null") return;
      if (event.data.type === "lawani:pitchdeck-activate") {
        overlayActive = true;
        closing = false;
        deck.classList.remove("is-leaving");
        syncMedia();
        slides[activeIndex].focus({ preventScroll: true });
      }
      if (event.data.type === "lawani:pitchdeck-deactivate") {
        overlayActive = false;
        setMenu(false, false);
        syncMedia();
      }
    });
  }

  const initial = slides.findIndex((slide) => location.hash === `#${slide.id}`);
  activeIndex = initial >= 0 ? initial : 0;
  setMenu(false, false);
  setActiveVisuals(activeIndex);
  scope.frame(() => {
    setPosition(positionFor(slides[activeIndex]));
    document.body.classList.add("is-deck-ready");
    syncMedia();
    if (overlayActive) slides[activeIndex].focus({ preventScroll: true });
    if (embedded) window.parent.postMessage({ type: "lawani:pitchdeck-ready" }, location.origin);
  });
  scope.add(() => document.body.classList.remove("is-deck-ready"));
}
