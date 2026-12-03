"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * TEMPORARY: starts the drawn coffee cup (a plain browser script) on the home page, until the 3D
 * cup replaces it.
 */
export default function SiteRuntime() {
  const pathname = usePathname();
  useEffect(() => {
    import("@/scripts/site-entry.js").then((entry) => entry.initialize());
  }, [pathname]);
  return null;
}
