import "@/styles/entries/privacy.css";
import { getSettings, pageMetadata, pageViewport } from "@/lib/content";
import MenuReel from "@/components/site/MenuReel";
import MobileMenu from "@/components/site/MobileMenu";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import PrivacyContent from "@/content/privacy";
import BodyClass from "@/components/site/BodyClass";
import PageStylesheet from "@/components/site/PageStylesheet";

export const generateMetadata = () => pageMetadata("privacy", "/privacy");
export const generateViewport = () => pageViewport("privacy");

export default async function PrivacyPage() {
  const settings = await getSettings();
  return (
    <>
      <BodyClass name="ll-site-footer-page cookie-privacy-page" />
      <PageStylesheet entry="privacy" />
      <SiteHeader note={settings.headerNotes.privacy} />
      <MobileMenu />
      <MenuReel label="Meet Leonard Lawani" />
      <main id="main-content" className="cookie-privacy-page__content" data-page="ll-site-footer-page cookie-privacy-page">
        <PrivacyContent />
      </main>
      <SiteFooter />
    </>
  );
}
