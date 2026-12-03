import "@/styles/entries/case-study.css";
import CaseStudy from "@/components/case-study/CaseStudy";
import MenuReel from "@/components/site/MenuReel";
import MobileMenu from "@/components/site/MobileMenu";
import ProjectFooter from "@/components/site/ProjectFooter";
import ScrollProgress from "@/components/site/ScrollProgress";
import SiteHeader from "@/components/site/SiteHeader";
import { buildMetadata, buildViewport, getProject, getProjects, getSettings } from "@/lib/content";
import config from "@payload-config";
import { getPayload } from "payload";
import BodyClass from "@/components/site/BodyClass";
import PageStylesheet from "@/components/site/PageStylesheet";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getProjects()).map((project) => ({ slug: project.slug }));
}

async function projectSeo(slug: string) {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({ collection: "projects", where: { slug: { equals: slug } }, depth: 1, limit: 1 });
  return docs[0]?.seo;
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const { project } = await getProject(slug);
  const seo = await projectSeo(slug);
  return buildMetadata(
    { title: seo?.title || `${project.title} | Lawani St`, description: seo?.description || project.summary, socialDescription: seo?.socialDescription, image: seo?.image, imageAlt: seo?.imageAlt },
    `/${slug}`,
    "article",
  );
}

export function generateViewport() {
  return buildViewport("#e8e7e1");
}

export default async function CaseStudyPage({ params }: Params) {
  const { slug } = await params;
  const [{ project, number, next }, settings] = await Promise.all([getProject(slug), getSettings()]);
  return (
    <>
      <BodyClass name={`case-study case-study--${slug}`} />
      <PageStylesheet entry="case-study" />
      <SiteHeader note={settings.headerNotes.caseStudies} />
      <ScrollProgress />
      <MobileMenu />
      <MenuReel />
      <main id="main-content" data-page={`case-study case-study--${slug}`}>
        <CaseStudy project={project} number={number} next={next} />
        <ProjectFooter />
      </main>
    </>
  );
}
