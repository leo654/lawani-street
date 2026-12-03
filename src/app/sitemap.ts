import type { MetadataRoute } from "next";
import { getProjects } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await getProjects();
  const paths = ["/", "/work", ...projects.map((p) => `/${p.slug}`), "/contact", "/privacy", "/pitchdeck"];
  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
