"use client";

/*
 * Entry points for the 3D layer that stay light: three.js, React Three Fiber and the scenes load
 * only when a page has a 3D slot near the screen, after the first paint.
 */
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { stage } from "./stage-store";

const Stage = dynamic(() => import("./Stage"), { ssr: false });
const FooterFieldView = dynamic(() => import("./views").then((m) => m.FooterFieldView), { ssr: false });
const CupView = dynamic(() => import("./views").then((m) => m.CupView), { ssr: false });

/** Mounts the shared canvas once some slot wants it. Lives in the site layout. */
export function StageHost() {
  const wanted = useSyncExternalStore(stage.subscribe, () => stage.slotCount > 0, () => false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (wanted && !mounted) {
      const id = requestAnimationFrame(() => setMounted(true));
      return () => cancelAnimationFrame(id);
    }
  }, [wanted, mounted]);
  return mounted ? <Stage /> : null;
}

/** Light enough for 3D: no reduced motion, no Save-Data or 2G, more than 2GB of memory. */
function capable(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (nav.deviceMemory && nav.deviceMemory <= 2) return false;
  if (nav.connection && (nav.connection.saveData || /(^|-)2g$/.test(nav.connection.effectiveType || ""))) return false;
  return true;
}

/** Renders `children` once `ref`'s element comes within `margin` of the screen. */
function useNear(margin: string) {
  const ref = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const host = ref.current?.parentElement;
    // The home footer shows a photograph in this panel (nonstop-footer.css hides the field there).
    if (!host || !capable() || document.body.classList.contains("home-index")) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setNear(true);
      },
      { rootMargin: margin },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [margin]);
  return { ref, near };
}

/**
 * The faint ribbons in the site footer's wordmark panel (privacy and 404 pages; the home footer
 * shows a photograph there instead). Place inside `.ll-footer__marquee`.
 */
export function FooterFieldSlot() {
  const { ref, near } = useNear("360px 0px");
  return (
    <>
      <span ref={ref} hidden />
      {near && <FooterFieldView />}
    </>
  );
}

/** While the 3D cup is being reviewed it replaces the drawn one only with `?cup=3d` in the address. */
export function cup3dRequested(): boolean {
  return new URLSearchParams(window.location.search).get("cup") === "3d";
}

/**
 * The 3D coffee cup, drawn over the `[data-cup-3d]` box it is placed in. It loads as the box nears
 * the screen.
 */
export function CupSlot() {
  const ref = useRef<HTMLSpanElement>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host || !cup3dRequested()) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setRoot(host);
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <span ref={ref} hidden />
      {root && <CupView root={root} />}
    </>
  );
}
