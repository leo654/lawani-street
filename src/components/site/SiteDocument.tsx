import type { ReactNode } from "react";
import FontFaces from "./FontFaces";
import SiteRuntime from "./SiteRuntime";
import MotionRoot from "@/motion/MotionRoot";
import LivePreviewRefresh from "@/components/cms/LivePreviewRefresh";
import { CSS_FAILSAFE_SCRIPT, FIRST_PAINT_CSS, INTRO_SCRIPT } from "@/lib/inline-scripts";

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
  children: ReactNode;
};

/**
 * The <html> and <body> shell shared by every root layout. Pages identify themselves with
 * data-page on their <main> (e.g. "case-study case-study--vatug"); the stylesheets match that.
 */
export default function SiteDocument({ bodyId, lightTheme = true, noJsClass = true, head, deck = false, children }: Props) {
  const theme = lightTheme ? { "data-theme-mode": "light", "data-theme": "light" } : {};
  return (
    <html lang="en" className={noJsClass ? "no-js" : undefined} {...theme} suppressHydrationWarning>
      {/* A root layout's <head> (App Router); the rule below is aimed at the Pages Router. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <style id="ll-first-paint" dangerouslySetInnerHTML={{ __html: FIRST_PAINT_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: CSS_FAILSAFE_SCRIPT }} />
        <FontFaces />
        {head}
      </head>
      <body id={bodyId} suppressHydrationWarning>
        {children}
        <MotionRoot deck={deck} />
        <SiteRuntime />
        {process.env.NODE_ENV === "development" && <LivePreviewRefresh />}
      </body>
    </html>
  );
}
