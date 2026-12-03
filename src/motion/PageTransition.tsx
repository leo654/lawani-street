"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { BASE_PATH } from "@/lib/site";
import { session } from "@/lib/storage";
import { gsap } from "./gsap";
import { pageChange } from "./navigation";
import { motionState, reducedMotion, scrollTo, setNavigator } from "./runtime";

/*
 * Page transition: four vertical bands sweep up over the page, hold while the next page loads, then
 * pull away on arrival, in the order [2, 0, 3, 1].
 *
 * Why it stays smooth:
 *  - the bands are Web Animations on `transform` only, so they run on the compositor and keep their
 *    pace while the page underneath is busy;
 *  - the click itself does almost nothing: the colour is read before the root class flips;
 *  - one colour for the whole transition: the leaving page's colour is carried over (sessionStorage +
 *    --ll-arrive-colour, set before first paint by the intro script) so the curtain never changes shade;
 *  - the next page is prefetched on hover/touch/focus and again when the cover starts;
 *  - the reveal starts the moment the new page is ready (motion kit booted, fonts, first-screen images
 *    decoded) instead of after a fixed wait, and the page intro waits for the last band to clear.
 *
 * Pages under the site layout change in-app: once the curtain is closed the leaving page's motion is
 * taken down, the router swaps the page, and the bands lift off the new one. Anything else (the
 * résumé page, a failed fetch) is a full page load, and its arrival lifts the same curtain.
 */
const BAND_ORDER = [2, 0, 3, 1];
const COVER = { duration: 640, easing: "cubic-bezier(0.45, 0, 0.15, 1)", stagger: 50, leaveAt: 0.82 };
const REVEAL = { duration: 880, easing: "cubic-bezier(0.55, 0, 0.1, 1)", stagger: 50 };
const REVEAL_MAX_WAIT = 1400;
const IMAGE_MAX_WAIT = 600;
const FLAG_KEY = "ll-page-transition";
const COLOUR_KEY = "ll-page-transition-colour";
/** Give up on an in-app page change after this long and load the page in full. */
const IN_APP_MAX_WAIT = 8000;

/** The site path of a same-origin URL (without the base path GitHub Pages serves it under). */
function sitePath(url: URL): string {
  const path = BASE_PATH && url.pathname.startsWith(BASE_PATH) ? url.pathname.slice(BASE_PATH.length) || "/" : url.pathname;
  return path.replace(/\.html$/, "").replace(/\/index$/, "/") || "/";
}

const prefetched = new Set<string>();

function prefetchPage(href: string) {
  try {
    const url = new URL(href, location.href);
    const key = url.pathname + url.search;
    if (url.origin !== location.origin || prefetched.has(key) || url.pathname === location.pathname) return;
    if (/\.[a-z0-9]+$/i.test(url.pathname) && !/\.html?$/i.test(url.pathname)) return;
    if (/\/pitchdeck(\.html)?$/.test(url.pathname)) return; // the overlay preloads its own deck
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType || ""))) return;
    prefetched.add(key);
    const link = document.createElement("link");
    if (link.relList?.supports?.("prefetch")) {
      link.rel = "prefetch";
      link.as = "document";
      link.href = url.href;
      document.head.appendChild(link);
    } else {
      fetch(url.href, { credentials: "same-origin" }).catch(() => {});
    }
  } catch {}
}

/** First-screen images still loading: reveal onto pictures, not holes (capped, so a slow one never holds the curtain). */
function firstScreenImages(): Promise<unknown> {
  const limit = innerHeight * 0.75;
  const pending: Promise<unknown>[] = [];
  for (const image of Array.from(document.images)) {
    if (image.complete) continue;
    const rect = image.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2 || rect.bottom < 0 || rect.top > limit) continue;
    pending.push(image.decode().catch(() => {}));
  }
  if (!pending.length) return Promise.resolve();
  return Promise.race([Promise.all(pending), new Promise((resolve) => setTimeout(resolve, IMAGE_MAX_WAIT))]);
}

/** Calls back once the page is ready to be looked at (motion kit booted, fonts, first-screen images), at most REVEAL_MAX_WAIT later. */
function whenSettled(callback: () => void): () => void {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    clearTimeout(cap);
    requestAnimationFrame(callback);
  };
  const cap = setTimeout(go, REVEAL_MAX_WAIT);
  const booted = new Promise<void>((resolve) => {
    if (motionState.booted) resolve();
    else window.addEventListener("mk:booted", () => resolve(), { once: true });
  });
  Promise.all([booted, document.fonts?.ready ?? Promise.resolve()]).then(firstScreenImages).then(go, go);
  return () => {
    done = true;
    clearTimeout(cap);
  };
}

function pageColour(): string {
  let colour = getComputedStyle(document.body).backgroundColor;
  if (!colour || colour === "transparent" || /rgba\(.*,\s*0\)$/.test(colour)) colour = getComputedStyle(document.documentElement).backgroundColor;
  return colour && colour !== "transparent" ? colour : "#efeee8";
}

const canAnimateBands = () => !reducedMotion() && typeof Element.prototype.animate === "function";

/** The URL a click on `link` takes over with the curtain, or null when the browser should just follow it. */
function curtainTarget(link: HTMLAnchorElement | null, event: MouseEvent, onDeck: boolean): URL | null {
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return null;
  const raw = link.getAttribute("href");
  if (!raw || raw.startsWith("#") || /^(?:mailto|tel|javascript):/i.test(raw)) return null;
  let target: URL;
  try {
    target = new URL(link.href, location.href);
  } catch {
    return null;
  }
  if (target.origin !== location.origin) return null;
  if (target.pathname === location.pathname && target.search === location.search) return null;
  // Résumé links open the full-screen overlay; the curtain must not also run and leave the page.
  if (/\/pitchdeck(\.html)?$/.test(target.pathname) && !onDeck) return null;
  return target;
}

/** The curtain between pages. `deck` is set on the résumé page, whose own links leave through it. */
export default function PageTransition({ deck = false }: { deck?: boolean }) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const current = useRef(pathname);
  /** Called once the router has put the next page in place. */
  const arrived = useRef<((path: string) => void) | null>(null);

  useEffect(() => {
    if (current.current === pathname) return;
    current.current = pathname;
    arrived.current?.(pathname);
  }, [pathname]);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const root = document.documentElement;
    const bands = Array.from(overlay.children) as HTMLElement[];
    const ordered = BAND_ORDER.map((index) => bands[index]);
    let running: Animation[] = [];
    const timers: number[] = [];
    let cancelSettled: (() => void) | null = null;

    const paint = (colour?: string) => overlay.style.setProperty("--ll-band-colour", colour || pageColour());
    const stopBands = () => {
      running.forEach((animation) => {
        try {
          animation.cancel();
        } catch {}
      });
      running = [];
    };

    /** Sweeps the bands over (from the bottom) or off (towards the top); returns the last animation. */
    const sweep = (cover: boolean, timing: typeof COVER | typeof REVEAL) => {
      stopBands();
      const frames = cover ? [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }] : [{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }];
      ordered.forEach((band, order) => {
        band.style.transformOrigin = cover ? "50% 100%" : "50% 0%";
        running.push(band.animate(frames, { duration: timing.duration, delay: order * timing.stagger, easing: timing.easing, fill: "both" }));
      });
      return running[running.length - 1];
    };

    // While the curtain moves the page behind it holds still: GSAP's ticker sleeps, videos pause and CSS
    // animations pause. It is only thawed if the navigation never happens.
    let pausedVideos: HTMLVideoElement[] = [];
    let pausedAnimations: Animation[] = [];
    let tickerAsleep = false;
    const freezeCssMotion = () => {
      if (!document.getAnimations || !root.classList.contains("ll-page-leaving")) return;
      for (const animation of document.getAnimations()) {
        const css = animation instanceof CSSTransition || animation instanceof CSSAnimation;
        if (!css || animation.playState === "paused" || animation.playState === "finished") continue;
        const target = (animation.effect as KeyframeEffect | null)?.target;
        if (target instanceof Element && target.closest(".ll-page-transition")) continue;
        animation.pause();
        pausedAnimations.push(animation);
      }
    };
    const freezePage = () => {
      requestAnimationFrame(freezeCssMotion);
      gsap.ticker.sleep();
      tickerAsleep = true;
      pausedVideos = Array.from(document.querySelectorAll("video")).filter((video) => !video.paused && !video.ended);
      pausedVideos.forEach((video) => video.pause());
    };
    const thawPage = () => {
      if (tickerAsleep) {
        tickerAsleep = false;
        gsap.ticker.wake();
      }
      pausedVideos.filter((video) => video.isConnected).forEach((video) => video.play()?.catch(() => {}));
      pausedVideos = [];
      pausedAnimations.filter((animation) => (animation.effect as KeyframeEffect | null)?.target?.isConnected).forEach((animation) => animation.play());
      pausedAnimations = [];
    };
    const reset = () => {
      stopBands();
      root.classList.remove("ll-page-leaving");
      overlay.classList.remove("is-covering", "is-leaving");
      thawPage();
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    window.addEventListener("pageshow", onPageShow);

    const entering = session.getItem(FLAG_KEY) === "1";
    const carried = session.getItem(COLOUR_KEY) || "";
    session.removeItem(FLAG_KEY);
    session.removeItem(COLOUR_KEY);
    paint(entering ? carried : "");

    /** The bands pull away upward once the page in place has settled; its intro waits for them. */
    const reveal = () => {
      cancelSettled?.();
      cancelSettled = whenSettled(() => {
        const last = sweep(false, REVEAL);
        motionState.revealed = true;
        window.dispatchEvent(new CustomEvent("ll:page-reveal"));
        // The page intro waits for this: nothing on the page moves until the last band has cleared.
        const cleared = () => {
          motionState.cleared = true;
          reset();
          window.dispatchEvent(new CustomEvent("ll:page-cleared"));
        };
        last.finished.then(cleared, cleared);
      });
    };

    /** The next page will arrive under the closed curtain: its intro waits for the reveal. */
    const expectArrival = () => {
      motionState.arriving = true;
      motionState.revealed = false;
      motionState.cleared = false;
      root.classList.add("mk-intro-pending");
    };

    // Arrival by a full page load: start fully covered (in the colour we left), then lift.
    if (entering && canAnimateBands()) {
      motionState.arriving = true;
      overlay.classList.add("is-covering");
      root.classList.remove("mk-arriving");
      reveal();
    } else {
      root.classList.remove("mk-arriving");
    }

    /** An in-app page change waiting for the router: where to, and the full-load fallback. */
    let pending: { path: string; href: string; hash: string; timer: number; back?: boolean } | null = null;

    // Back and forward return to where the visitor was on that page. The browser would restore the
    // position before the router has swapped the page back, so the curtain does it instead.
    const positions = new Map<string, number>();
    const remember = () => positions.set(current.current, window.scrollY);
    history.scrollRestoration = "manual";
    const autoRestore = () => (history.scrollRestoration = "auto"); // reloads keep their place
    const manualRestore = (event: PageTransitionEvent) => event.persisted && (history.scrollRestoration = "manual");
    window.addEventListener("pagehide", autoRestore);
    window.addEventListener("pageshow", manualRestore);

    /** Shows the page the router has just put in place, from the top (or its #anchor). */
    arrived.current = (path) => {
      const expected = pending;
      pending = null;
      if (expected) clearTimeout(expected.timer);
      if (!expected && pageChange.leavingFrom === null) return; // a change this curtain did not start
      session.removeItem(FLAG_KEY);
      session.removeItem(COLOUR_KEY);
      stopBands();
      const animated = canAnimateBands();
      if (animated) overlay.classList.add("is-covering");
      overlay.classList.remove("is-leaving");
      root.classList.remove("ll-page-leaving");
      thawPage();
      const hash = expected && expected.path === path ? expected.hash : location.hash;
      let anchor: HTMLElement | null = null;
      try {
        anchor = hash.length > 1 ? document.querySelector<HTMLElement>(hash) : null;
      } catch {}
      const top = anchor ?? (expected?.back ? (positions.get(path) ?? 0) : 0);
      scrollTo(top, { immediate: true, force: true });
      if (typeof top === "number") window.scrollTo(0, top);
      pageChange.arrived();
      if (animated) reveal();
      else {
        motionState.arriving = false;
        root.classList.remove("mk-intro-pending");
      }
    };

    /** Swaps the page in-app; the page's motion is taken down first (unseen, under the curtain). */
    const swapPage = (target: URL) => {
      const path = sitePath(target);
      remember();
      pageChange.leave(current.current);
      pending = {
        path,
        href: target.href,
        hash: target.hash,
        // The router never put the page in place (offline, a missing file): load it in full.
        timer: window.setTimeout(() => {
          pending = null;
          location.assign(target.href);
        }, IN_APP_MAX_WAIT),
      };
      router.push(path + target.search + target.hash, { scroll: false });
    };

    /**
     * Whether the router can swap to `target` without a full load: another page under this layout.
     * Under a base path (GitHub Pages) the home page loads in full: the router would show it at
     * /lawani-street without the closing slash, and the page's relative links and pictures would
     * then point outside the site.
     */
    const inApp = (target: URL) => {
      const path = sitePath(target);
      if (deck || target.origin !== location.origin || path === current.current) return false;
      if (BASE_PATH && path === "/") return false;
      return !/^\/(?:pitchdeck|me|team|admin|api)(?:\/|$)/.test(path);
    };

    const navigate = (destination: string) => {
      let target: URL;
      try {
        target = new URL(destination, location.href);
      } catch {
        return;
      }
      if (root.classList.contains("ll-page-leaving") || pending) return; // already on the way
      const swap = inApp(target);
      if (!canAnimateBands()) {
        if (swap) {
          expectArrival();
          swapPage(target);
        } else location.assign(target.href);
        return;
      }
      if (target.origin !== location.origin) {
        location.assign(target.href);
        return;
      }
      const colour = pageColour(); // read before the class change, while styles are clean
      // Set for a full load too: the router falls back to one when it cannot swap the page.
      session.setItem(FLAG_KEY, "1");
      session.setItem(COLOUR_KEY, colour);
      paint(colour);
      overlay.classList.add("is-leaving");
      root.classList.add("ll-page-leaving");
      window.dispatchEvent(new CustomEvent("ll:page-leave"));
      freezePage();
      if (!swap) prefetchPage(target.href); // the cover takes ~0.7s: enough for the next page to arrive

      let completed = false;
      const leave = () => {
        if (completed) return;
        completed = true;
        if (swap) {
          expectArrival();
          swapPage(target);
          return;
        }
        location.assign(target.href);
        // Still here six seconds later: the next page could not be fetched. Lift the curtain rather than
        // strand the visitor under it.
        timers.push(
          window.setTimeout(() => {
            session.removeItem(FLAG_KEY);
            session.removeItem(COLOUR_KEY);
            sweep(false, REVEAL).finished.then(reset, reset);
          }, 6000),
        );
      };
      timers.push(window.setTimeout(leave, 2000)); // never strand the visitor
      const last = sweep(true, COVER);
      // The last band is >98% across by `leaveAt`; leave then so the hold is only the load.
      timers.push(window.setTimeout(leave, (ordered.length - 1) * COVER.stagger + COVER.duration * COVER.leaveAt));
      last.finished.then(leave, leave);
    };

    // Back and forward: the router swaps the page straight away, so the curtain closes at once (no
    // sweep) and the new page arrives under it like any other.
    const onPopState = () => {
      const target = new URL(location.href);
      if (deck || sitePath(target) === current.current) return; // an #anchor on the same page
      if (pending) {
        clearTimeout(pending.timer);
        pending = null;
      }
      expectArrival();
      if (canAnimateBands()) {
        stopBands();
        const colour = pageColour();
        session.setItem(FLAG_KEY, "1");
        session.setItem(COLOUR_KEY, colour);
        paint(colour);
        overlay.classList.remove("is-leaving");
        overlay.classList.add("is-covering");
      }
      remember();
      pageChange.leave(current.current);
      pending = { path: sitePath(target), href: target.href, hash: target.hash, back: true, timer: window.setTimeout(() => location.reload(), IN_APP_MAX_WAIT) };
    };
    window.addEventListener("popstate", onPopState);

    setNavigator(navigate);

    // Warm a page that will load in full as soon as a visitor shows intent. (Pages swapped in-app
    // fetch their data while the curtain closes.)
    const warm = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const raw = link.getAttribute("href");
      if (!raw || raw.startsWith("#") || /^(?:mailto|tel|javascript):/i.test(raw)) return;
      try {
        if (inApp(new URL(link.href, location.href))) return;
      } catch {
        return;
      }
      prefetchPage(link.href);
    };
    const passive = { passive: true, capture: true } as const;
    document.addEventListener("pointerover", warm, passive);
    document.addEventListener("touchstart", warm, passive);
    document.addEventListener("focusin", warm, passive);

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      const target = curtainTarget(link, event, deck);
      if (!target) return;
      event.preventDefault();
      navigate(target.href);
    };
    document.addEventListener("click", onClick);

    return () => {
      cancelSettled?.();
      timers.forEach((id) => clearTimeout(id));
      if (pending) clearTimeout(pending.timer);
      arrived.current = null;
      setNavigator(null);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("pagehide", autoRestore);
      window.removeEventListener("pageshow", manualRestore);
      history.scrollRestoration = "auto";
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("pointerover", warm, passive);
      document.removeEventListener("touchstart", warm, passive);
      document.removeEventListener("focusin", warm, passive);
      document.removeEventListener("click", onClick);
      reset();
    };
  }, [deck, router]);

  return (
    <div className="ll-page-transition" aria-hidden="true" ref={overlayRef}>
      <span className="ll-page-band" />
      <span className="ll-page-band" />
      <span className="ll-page-band" />
      <span className="ll-page-band" />
    </div>
  );
}
