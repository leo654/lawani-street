"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { navigateTo, reducedMotion } from "./runtime";

const DECK_HASH = "#pitchdeck";
const DECK_FILE = "pitchdeck";
const DECK_VERSION = "20260911-production-1";

function isDeckLink(link: Element | null): link is HTMLAnchorElement {
  if (!(link instanceof HTMLAnchorElement) || !link.href) return false;
  try {
    const url = new URL(link.href, location.href);
    return url.origin === location.origin && url.pathname.endsWith(`/${DECK_FILE}`);
  } catch {
    return false;
  }
}

const isPlainClick = (event: MouseEvent, link: HTMLAnchorElement) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !link.hasAttribute("download") && (!link.target || link.target === "_self");

let controls: { open: (trigger?: HTMLElement | null) => void; close: () => void; dismiss: () => void } | null = null;

/** Opens the résumé overlay (from a button rather than a link). */
export const openResume = (trigger?: HTMLElement | null) => controls?.open(trigger);
export const closeResume = () => controls?.close();

/**
 * The résumé deck as a full-screen overlay. The deck page loads in an iframe (its own stylesheet,
 * kept apart from the page's), preloaded when the page is idle or a résumé link shows intent.
 * Links to /pitchdeck open it in place; #pitchdeck in the address opens it on arrival.
 */
export default function ResumeOverlay() {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const pathname = usePathname();
  const shownOn = useRef(pathname);

  // A page change with the overlay up (back or forward) leaves it behind: it closes at once.
  useEffect(() => {
    if (shownOn.current === pathname) return;
    shownOn.current = pathname;
    controls?.dismiss();
  }, [pathname]);

  useEffect(() => {
    const root = rootRef.current;
    const frame = frameRef.current;
    if (!root || !frame) return;
    const timers = new Set<number>();
    const later = (callback: () => void, delay: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        callback();
      }, delay);
      timers.add(id);
      return id;
    };
    const cancel = (id: number) => {
      clearTimeout(id);
      timers.delete(id);
    };

    let deckRequested = false;
    let activeTrigger: HTMLElement | null = null;
    let previousUrl = "";
    let ready = false;
    let open = false;
    let closing = false;
    let closeTimer = 0;
    let activationTimer = 0;
    let focusTimer = 0;
    let scrollPosition = 0;
    let pageStyles: { bodyOverflow: string; bodyPaddingRight: string; htmlOverflow: string } | null = null;
    let inertNodes: Array<{ node: HTMLElement; inert: boolean }> = [];
    let pendingNavigation = "";
    let pausedVideos: HTMLVideoElement[] = [];
    let openGate: (() => void) | null = null;
    let openGateTimer = 0;

    const deckUrl = () => {
      const url = new URL(DECK_FILE, document.baseURI);
      url.searchParams.set("embedded", "1");
      url.searchParams.set("v", DECK_VERSION);
      return url.href;
    };
    const loadDeck = () => {
      if (deckRequested) return;
      deckRequested = true;
      ready = false;
      root.classList.remove("is-ready");
      frame.src = deckUrl();
    };
    const postToDeck = (type: string) => {
      if (ready && frame.contentWindow) frame.contentWindow.postMessage({ type }, location.origin);
    };
    const scheduleDeckActivation = () => {
      cancel(activationTimer);
      cancel(focusTimer);
      if (!open || !ready || !root.classList.contains("is-open")) return;
      activationTimer = later(
        () => {
          if (!open || !ready || !root.classList.contains("is-open")) return;
          postToDeck("lawani:pitchdeck-activate");
          focusTimer = later(() => open && frame.isConnected && frame.focus({ preventScroll: true }), reducedMotion() ? 0 : 120);
        },
        reducedMotion() ? 0 : 400,
      );
    };

    const lockPage = () => {
      const { body, documentElement: html } = document;
      scrollPosition = scrollY;
      pageStyles = { bodyOverflow: body.style.overflow, bodyPaddingRight: body.style.paddingRight, htmlOverflow: html.style.overflow };
      const scrollbarWidth = Math.max(0, innerWidth - html.clientWidth);
      body.classList.add("ll-pitch-overlay-open");
      body.style.overflow = "hidden";
      html.style.overflow = "hidden";
      if (scrollbarWidth) body.style.paddingRight = `${scrollbarWidth}px`;
      inertNodes = [];
      Array.from(body.children).forEach((node) => {
        if (node === root || !(node instanceof HTMLElement)) return;
        inertNodes.push({ node, inert: node.inert });
        node.inert = true;
      });
    };
    const unlockPage = (restoreScroll = true) => {
      const { body, documentElement: html } = document;
      inertNodes.forEach((entry) => entry.node.isConnected && (entry.node.inert = entry.inert));
      inertNodes = [];
      body.classList.remove("ll-pitch-overlay-open");
      if (!pageStyles) return; // already unlocked
      body.style.overflow = pageStyles.bodyOverflow;
      body.style.paddingRight = pageStyles.bodyPaddingRight;
      html.style.overflow = pageStyles.htmlOverflow;
      pageStyles = null;
      if (restoreScroll) window.scrollTo(0, scrollPosition);
    };
    const pausePageMotion = () => {
      pausedVideos = Array.from(document.querySelectorAll("video")).filter((video) => !video.paused);
      pausedVideos.forEach((video) => video.pause());
      document.dispatchEvent(new CustomEvent("lawani:pitchdeck-open"));
    };
    const resumePageMotion = () => {
      document.dispatchEvent(new CustomEvent("lawani:pitchdeck-closed"));
      pausedVideos.forEach((video) => video.isConnected && !document.hidden && video.play()?.catch(() => {}));
      pausedVideos = [];
    };
    const setPitchHash = () => {
      const url = new URL(location.href);
      if (url.hash === DECK_HASH) return;
      url.hash = DECK_HASH;
      history.replaceState(history.state, "", url);
    };
    const clearPitchHash = () => {
      if (location.hash === DECK_HASH) history.replaceState(history.state, "", previousUrl || location.pathname + location.search);
    };

    const show = (trigger: HTMLElement | null, updateHistory: boolean) => {
      if (open || closing) return;
      activeTrigger = trigger || document.querySelector('a[href$="pitchdeck"]');
      previousUrl = location.pathname + location.search + (location.hash === DECK_HASH ? "" : location.hash);
      open = true;
      closing = false;
      cancel(closeTimer);
      loadDeck();
      if (updateHistory) setPitchHash();
      lockPage();
      pausePageMotion();
      root.classList.remove("is-closing");
      root.classList.add("is-visible");
      root.setAttribute("aria-hidden", "false");

      // Fade in once the deck has loaded, so it never pops in after the fade has started (it is normally
      // preloaded, so this is immediate; 1.2s is the safety limit).
      const begin = () => {
        openGate = null;
        cancel(openGateTimer);
        if (!open || root.classList.contains("is-open")) return;
        root.classList.add("is-open");
        scheduleDeckActivation();
      };
      requestAnimationFrame(() => {
        if (!open) return;
        if (ready || reducedMotion()) return begin();
        openGate = begin;
        openGateTimer = later(begin, 1200);
      });
    };

    const finishClose = (samePage = true) => {
      cancel(activationTimer);
      cancel(focusTimer);
      cancel(closeTimer);
      root.classList.remove("is-visible", "is-closing", "is-open");
      root.setAttribute("aria-hidden", "true");
      unlockPage(samePage);
      const focusTarget = activeTrigger;
      activeTrigger = null;
      closing = false;
      if (pendingNavigation) {
        const destination = pendingNavigation;
        pendingNavigation = "";
        pausedVideos = [];
        navigateTo(destination);
        return;
      }
      resumePageMotion();
      if (samePage && focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
    };

    const hide = (updateHistory: boolean) => {
      if (!open || closing) return;
      open = false;
      closing = true;
      openGate = null;
      cancel(openGateTimer);
      cancel(activationTimer);
      cancel(focusTimer);
      postToDeck("lawani:pitchdeck-deactivate");
      root.classList.add("is-closing");
      root.classList.remove("is-open");
      if (updateHistory) clearPitchHash();
      if (reducedMotion()) return finishClose();
      let settled = false;
      const finish = (event?: TransitionEvent) => {
        if (settled || (event && (event.target !== root || event.propertyName !== "opacity"))) return;
        settled = true;
        root.removeEventListener("transitionend", finish);
        cancel(closeTimer);
        finishClose();
      };
      root.addEventListener("transitionend", finish);
      closeTimer = later(finish, 520);
    };

    controls = {
      open: (trigger) => show(trigger ?? null, true),
      close: () => hide(true),
      dismiss: () => {
        if (!open && !closing) return;
        open = false;
        closing = false;
        openGate = null;
        cancel(openGateTimer);
        postToDeck("lawani:pitchdeck-deactivate");
        pendingNavigation = "";
        finishClose(false);
      },
    };

    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") ?? null;
      if (!isDeckLink(link) || !isPlainClick(event, link)) return;
      event.preventDefault();
      show(link, true);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !open) return;
      event.preventDefault();
      hide(true);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || !event.data || event.origin !== location.origin) return;
      const { type, href } = event.data as { type?: string; href?: string };
      if (type === "lawani:pitchdeck-ready") {
        ready = true;
        root.classList.add("is-ready");
        if (open && openGate) openGate();
        else if (open) scheduleDeckActivation();
        else postToDeck("lawani:pitchdeck-deactivate");
      }
      if (type === "lawani:pitchdeck-close") hide(true);
      if (type === "lawani:pitchdeck-navigate" && href) {
        try {
          const destination = new URL(href, location.href);
          if (destination.origin !== location.origin) return;
          pendingNavigation = destination.href;
          hide(true);
        } catch {}
      }
    };
    const onHashChange = () => {
      if (location.hash === DECK_HASH && !open) show(null, false);
      if (location.hash !== DECK_HASH && open) hide(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("message", onMessage);
    window.addEventListener("hashchange", onHashChange);

    if (location.hash === DECK_HASH) show(null, false);

    // Preload the deck once the page is idle, or as soon as someone shows intent (hover / touch). The deck
    // brings about 15MB of pictures and film with it, so phones and tablets (and anyone on Save-Data or a slow
    // connection) only load it on intent: a touch on a résumé link starts it before the tap lands.
    const idlePreloadAllowed = () => {
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      if (connection && (connection.saveData || /(^|-)(2g|3g)$/.test(connection.effectiveType || ""))) return false;
      return !window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    };
    let idleHandle = 0;
    const whenIdle = () => {
      if (!idlePreloadAllowed()) return;
      if ("requestIdleCallback" in window) idleHandle = window.requestIdleCallback(loadDeck, { timeout: 4000 });
      else later(loadDeck, 2500);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    const onIntent = (event: Event) => {
      if (isDeckLink((event.target as Element | null)?.closest?.("a[href]") ?? null)) loadDeck();
    };
    const intent = { passive: true, capture: true } as const;
    const intentTypes = ["pointerenter", "touchstart", "focusin"] as const;
    intentTypes.forEach((type) => document.addEventListener(type, onIntent, intent));

    return () => {
      if (open) {
        pendingNavigation = "";
        finishClose();
      }
      controls = null;
      timers.forEach((id) => clearTimeout(id));
      if (idleHandle) window.cancelIdleCallback?.(idleHandle);
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("load", whenIdle);
      intentTypes.forEach((type) => document.removeEventListener(type, onIntent, intent));
    };
  }, []);

  return (
    <div className="ll-pitch-overlay" role="dialog" aria-modal="true" aria-label="Lawani St resume" aria-hidden="true" ref={rootRef}>
      <div className="ll-pitch-overlay__surface">
        <iframe className="ll-pitch-overlay__deck" title="Lawani St resume" allow="autoplay" ref={frameRef} />
      </div>
    </div>
  );
}
