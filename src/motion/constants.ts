/** Motion timings and thresholds shared by the site's components. */

/** A duration token from the stylesheets (motion-system.css), in milliseconds. */
export function cssDuration(name: string, fallback: number): number {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const amount = parseFloat(value);
  if (!Number.isFinite(amount)) return fallback;
  return value.includes("ms") ? amount : amount * 1000;
}

/** An easing token from the stylesheets (motion-system.css). */
export function cssEasing(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** Component-scale transitions (menus, panels): duration and easing. */
export const componentTiming = () => ({
  duration: cssDuration("--motion-component", 420),
  easing: cssEasing("--motion-ease-out", "cubic-bezier(0.16, 1, 0.3, 1)"),
});

export const SCROLL = {
  /** Share of the home hero's height scrolled before the header changes. */
  HERO_PAST_THRESHOLD: 0.55,
  /** How far down the screen a section must reach to name itself in the header. */
  NAV_NOTE_THRESHOLD: 0.46,
  SERVICE_LINK_THRESHOLD: [0.25, 0.5, 0.75],
  SERVICE_LINK_ROOT_MARGIN: "-18% 0px -52% 0px",
} as const;
