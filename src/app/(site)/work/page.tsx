import "@/styles/entries/work.css";
import { getSettings, pageMetadata, pageViewport } from "@/lib/content";
import MenuReel from "@/components/site/MenuReel";
import MobileMenu from "@/components/site/MobileMenu";
import ProjectFooter from "@/components/site/ProjectFooter";
import SiteHeader from "@/components/site/SiteHeader";
import WorkIndex from "@/components/work/WorkIndex";
import BodyClass from "@/components/site/BodyClass";
import PageStylesheet from "@/components/site/PageStylesheet";

export const generateMetadata = () => pageMetadata("work", "/work");
export const generateViewport = () => pageViewport("work");

export default async function WorkPage() {
  const settings = await getSettings();
  return (
    <>
      <BodyClass name="work-index" />
      <PageStylesheet entry="work" />
      <SiteHeader note={settings.headerNotes.work} contact="booking" />
      <MobileMenu current="work" />
      <MenuReel />
      <main id="main-content" data-page="work-index">
        <WorkIndex />
        <ProjectFooter utilityId="work-footer-navigation" />
      </main>
    </>
  );
}
