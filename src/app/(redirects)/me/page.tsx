import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About | Lawani St",
  description: "Meet Leonard Lawani, the independent designer behind Lawani St.",
  robots: "noindex, follow",
  alternates: { canonical: `${SITE_URL}/#about` },
};

export default function AboutRedirect() {
  return (
    <main id="main-content" aria-label="Redirect notice">
      <p>
        Continue to <a href="./#about">About Lawani St.</a>
      </p>
    </main>
  );
}
