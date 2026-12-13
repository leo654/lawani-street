import "@/styles/entries/error.css";
import MenuReel from "@/components/site/MenuReel";
import MobileMenu from "@/components/site/MobileMenu";
import SiteDocument from "@/components/site/SiteDocument";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import NotFoundContent from "@/content/not-found";
import { getSettings, pageMetadata, pageViewport } from "@/lib/content";
import { BASE_PATH } from "@/lib/site";
import BodyClass from "@/components/site/BodyClass";

export const generateMetadata = () => pageMetadata("notFound");
export const generateViewport = () => pageViewport("notFound");

/** The 404 page. It can be served at any missing address, so relative links resolve from the site root. */
export default async function GlobalNotFound() {
  const settings = await getSettings();
  return (
    <SiteDocument
      lightTheme={false}
      noJsClass={false}
      skipLink={false}
      bodyId="top"
      head={<base href={`${BASE_PATH}/`} />}
    >
      <BodyClass name="ll-site-footer-page ll-error-page" />
      <SiteHeader note={settings.headerNotes.notFound} />
      <MobileMenu />
      <MenuReel label="Meet Leonard Lawani" />
      <main id="main-content" className="ll-error-page__main" data-page="ll-site-footer-page ll-error-page">
        <NotFoundContent />
      </main>
      <SiteFooter />
    </SiteDocument>
  );
}
