import SiteDocument from "@/components/site/SiteDocument";

/**
 * Root layout for the site's pages (home, work, case studies, contact, privacy).
 * Each page marks its <main> with data-page; the stylesheets key off that.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteDocument bodyId="top">{children}</SiteDocument>;
}
