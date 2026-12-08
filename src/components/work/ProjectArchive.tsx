import { Fragment } from "react";
import ArrowIcon from "@/components/site/ArrowIcon";
import { getHomepageWorkProjects } from "@/lib/content";

/** The home page's expanding project list: a row per project that opens to show its pictures. */
export default async function ProjectArchive() {
  const projects = await getHomepageWorkProjects();
  return (
    <div className="lwa-archive" aria-label="Featured work archive">
      {projects.map((project, index) => {
        const detailId = `home-work-${project.slug}`;
        return (
          <article
            key={project.slug}
            className="lwa-project"
            data-work-item=""
            data-categories={project.fields.map((f) => f.toLowerCase()).join(" ")}
          >
            <button
              className="lwa-project__toggle"
              type="button"
              aria-expanded="false"
              aria-controls={detailId}
              data-work-toggle=""
            >
              <span className="lwa-project__title">{project.title}</span>
              <span className="lwa-project__tags">
                {project.fields.map((field) => (
                  <span key={field}>{field}</span>
                ))}
              </span>
              <span className="lwa-project__state" data-work-state="">
                ( + )
              </span>
              <span className="lwa-project__rail" aria-hidden="true">
                {project.listGallery.map((image) => (
                  <img
                    key={image.src}
                    src={image.src}
                    alt=""
                    width={image.width}
                    height={image.height}
                    loading={index === 0 ? "eager" : "lazy"}
                    decoding="async"
                  />
                ))}
              </span>
              <span className="lwa-project__summary-copy">{project.summary}</span>
            </button>
            <div className="lwa-project__detail" id={detailId} aria-hidden="true" data-work-detail="">
              <div className="lwa-project__detail-inner">
                <div className="lwa-project__summary">
                  <div className="lwa-project__actions">
                    <a className="ll-button" href={project.slug}>
                      <span>View case</span>
                      <ArrowIcon />
                    </a>
                    <a className="ll-button" href="contact">
                      <span>Start project</span>
                      <ArrowIcon />
                    </a>
                  </div>
                </div>
                <div
                  className="lwa-project__gallery"
                  data-work-gallery=""
                  tabIndex={0}
                  aria-label={`${project.title} project images`}
                >
                  {project.listGallery.map((image) => {
                    const img = (
                      <img
                        src={image.src}
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        loading={image.plain ? "eager" : "lazy"}
                        decoding="async"
                      />
                    );
                    return image.plain ? <Fragment key={image.src}>{img}</Fragment> : <figure key={image.src}>{img}</figure>;
                  })}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
