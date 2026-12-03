"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * Puts the page's identity (e.g. "case-study case-study--vatug") on <body>, where the stylesheets
 * look for it. Render it first in the page: on a full load its inline script runs while the HTML is
 * parsed, before anything is painted; on in-app navigation the layout effect swaps the classes.
 *
 * (A `body:has(> main[data-page~=…])` selector would avoid the script, but browsers re-check it on
 * every DOM change, which made each style recalculation cover the whole page.)
 */
export default function BodyClass({ name }: { name: string }) {
  // True only once the page is running in the browser: a page rendered there (in-app navigation)
  // skips the script, which React would not run anyway.
  const inBrowser = useSyncExternalStore(noSubscription, () => true, () => false);
  useLayoutEffect(() => {
    const classes = name.split(/\s+/).filter(Boolean);
    document.body.classList.add(...classes);
    return () => document.body.classList.remove(...classes);
  }, [name]);
  if (inBrowser) return null;
  return <script dangerouslySetInnerHTML={{ __html: `document.body.classList.add(${name.split(/\s+/).filter(Boolean).map((c) => JSON.stringify(c)).join(",")})` }} />;
}
