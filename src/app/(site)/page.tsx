import "@/styles/entries/home.css";
import "@/styles/home-balance.css";
import CaseReel from "@/components/home/CaseReel";
import ClientStrip from "@/components/home/ClientStrip";
import FeaturedWork from "@/components/home/FeaturedWork";
import HomeHero from "@/components/home/HomeHero";
import Manifesto from "@/components/home/Manifesto";
import Services from "@/components/home/Services";
import Showreel from "@/components/home/Showreel";
import { getHome, getSettings, pageMetadata, pageViewport } from "@/lib/content";
import MenuReel from "@/components/site/MenuReel";
import MobileMenu from "@/components/site/MobileMenu";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import BodyClass from "@/components/site/BodyClass";
import PageStylesheet from "@/components/site/PageStylesheet";

export const generateMetadata = () => pageMetadata("home", "/");
export const generateViewport = () => pageViewport("home");

export default async function HomePage() {
  const [settings, home] = await Promise.all([getSettings(), getHome()]);
  return (
    <>
      <BodyClass name="ll-site-footer-page home-index" />
      <PageStylesheet entry="home" />
      <SiteHeader note={settings.headerNotes.home} />
      <MobileMenu current="home" />
      <MenuReel />
      <main id="main-content" data-page="ll-site-footer-page home-index">
        <HomeHero hero={home.hero} />
        <Showreel hero={home.hero} />
        <FeaturedWork />
        <Services services={home.services} />
        <ClientStrip clients={home.clients} />
        <Manifesto about={home.about} />
        <CaseReel />
      </main>
      <SiteFooter />
    </>
  );
}
