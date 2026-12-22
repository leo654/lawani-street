import "@/styles/entries/contact.css";
import { getSettings, pageMetadata, pageViewport } from "@/lib/content";
import MenuReel from "@/components/site/MenuReel";
import MobileMenu from "@/components/site/MobileMenu";
import SiteHeader from "@/components/site/SiteHeader";
import ContactContent from "@/content/contact";
import BodyClass from "@/components/site/BodyClass";
import PageStylesheet from "@/components/site/PageStylesheet";

export const generateMetadata = () => pageMetadata("contact", "/contact");
export const generateViewport = () => pageViewport("contact");

export default async function ContactPage() {
  const settings = await getSettings();
  return (
    <>
      <BodyClass name="ll-contact-page" />
      <PageStylesheet entry="contact" />
      <div className="contact-background" aria-hidden="true" />
      <SiteHeader note={settings.headerNotes.contact} contactPage />
      <MobileMenu current="contact" />
      <MenuReel label="Meet Leonard Lawani" />
      <main id="main-content" className="contact-main" data-page="ll-contact-page">
        <ContactContent />
      </main>
    </>
  );
}
