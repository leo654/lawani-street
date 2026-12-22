import type { CSSProperties, ReactNode } from "react";
import FontFaces from "./FontFaces";
import InlineScript from "./InlineScript";
import SiteRuntime from "./SiteRuntime";
import MotionRoot from "@/motion/MotionRoot";
import LivePreviewRefresh from "@/components/cms/LivePreviewRefresh";
import { CSS_FAILSAFE_SCRIPT, FIRST_PAINT_CSS, INTRO_SCRIPT } from "@/lib/inline-scripts";
import { getBranding, getSettings } from "@/lib/content";

type Props = {
  bodyId?: string;
  /** Light theme attributes on <html> (every page except the deck and the 404). */
  lightTheme?: boolean;
  /** Start with the "no-js" class that the runtime swaps for "js" (every page except the 404). */
  noJsClass?: boolean;
  /** Extra tags for <head>. */
  head?: ReactNode;
  /** The résumé deck page (native scrolling, no page intro). */
  deck?: boolean;
  /** A "Skip to content" link to the page's <main id="main-content">. Off for the 404, whose <base> would send it home. */
  skipLink?: boolean;
  children: ReactNode;
};

/**
 * The <html> and <body> shell shared by every root layout. Pages identify themselves with
 * data-page on their <main> (e.g. "case-study case-study--vatug"); the stylesheets match that.
 */
export default async function SiteDocument({ bodyId, lightTheme = true, noJsClass = true, head, deck = false, skipLink = true, children }: Props) {
  const [branding, settings] = await Promise.all([getBranding(), getSettings()]);
  const accent = /^#[\da-fA-F]{6}$/.test(branding.accentColor ?? "") ? branding.accentColor! : "#ff4f12";
  const accentRgb = [1, 3, 5].map((start) => Number.parseInt(accent.slice(start, start + 2), 16)).join(", ");
  const textAdjustment = Number(settings.globalTextSizeAdjustment ?? 0);
  const allowedTextAdjustments = new Set([-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10]);
  const brandStyle = {
    "--ll-brand-orange": accent,
    "--ll-brand-orange-rgb": accentRgb,
    "--ll-sans": '"Gridlite", sans-serif',
    "--ll-mono": '"Gridlite", sans-serif',
    "--ll-global-text-size-adjustment": `${allowedTextAdjustments.has(textAdjustment) ? textAdjustment : 0}px`,
  } as CSSProperties;
  const theme = lightTheme ? { "data-theme-mode": "light", "data-theme": "light" } : {};
  return (
    <html lang="en" className={noJsClass ? "no-js" : undefined} style={brandStyle} {...theme} suppressHydrationWarning>
      {/* A root layout's <head> (App Router); the rule below is aimed at the Pages Router. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <InlineScript html={INTRO_SCRIPT} />
        <style id="ll-first-paint" dangerouslySetInnerHTML={{ __html: FIRST_PAINT_CSS }} />
        <InlineScript html={CSS_FAILSAFE_SCRIPT} />
        <FontFaces />
        {head}
      </head>
      <body id={bodyId} suppressHydrationWarning>
        {skipLink && (
          <a className="ll-skip-link" href="#main-content">
            Skip to content
          </a>
        )}
        {children}
        <MotionRoot deck={deck} />
        <SiteRuntime />
        {process.env.NODE_ENV === "development" && <LivePreviewRefresh />}
      </body>
    </html>
  );
}
