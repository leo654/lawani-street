import ArrowIcon from "@/components/site/ArrowIcon";
import { RichText } from "@payloadcms/richtext-lexical/react";
import type { ProjectView } from "@/lib/content";
import GalleryFigure from "./GalleryFigure";

type Props = {
  project: ProjectView;
  /** Two-digit case number, e.g. "04". */
  number: string;
  next: ProjectView;
};

const ROW_SHAPE = { normal: "", square: " cs-gallery__row--square", landscape: " cs-gallery__row--landscape" };

/**
 * Case study layout: project details and story in a sticky column on the left, pictures on the
 * right, and the next project at the end of both.
 */
export default function CaseStudy({ project, number, next }: Props) {
  return (
    <div className="cs-split">
      <aside className="cs-aside" aria-label="Project information">
        <div className="cs-aside__inner" data-lenis-prevent="">
          <section className="cs-hero" aria-labelledby="cs-title" data-ll-section-note={`${project.title} / Case ${number}`}>
            <span className="cs-hero__mark" aria-hidden="true">
              <img src={project.mark.src} alt="" width={project.mark.width} height={project.mark.height} decoding="async" />
            </span>
            <h1 className="cs-title ll-visually-hidden" id="cs-title">
              {project.title}
            </h1>
            <div className="cs-hero__meta">
              <ul className="cs-tags" aria-label="Project disciplines">
                {project.disciplines.map((discipline) => (
                  <li key={discipline}>{discipline}</li>
                ))}
              </ul>
              <ul className="cs-tags cs-project-date" aria-label="Project date">
                <li>
                  <time dateTime={project.date}>{project.date.slice(0, 4)}</time>
                </li>
              </ul>
            </div>
          </section>
          <div className="cs-story__copy cs-accordion">
            {project.story.map((section, index) => (
              <details key={index} className="cs-acc" data-mk-text="none" open={index === 0}>
                <summary className="cs-acc__summary">
                  <span>{section.heading}</span>
                  <span className="cs-acc__icon" aria-hidden="true" />
                </summary>
                <div className="cs-acc__panel">
                  {section.formattedText ? (
                    <RichText className="cs-acc__text cs-acc__rich" data={section.formattedText} />
                  ) : (
                    <p className="cs-acc__text">{section.text}</p>
                  )}
                </div>
              </details>
            ))}
          </div>
          <section className="cs-next" aria-labelledby="next-title" data-ll-section-note="Next project">
            <div className="cs-next__head">
              <p id="next-title" data-mk-text="none">
                Next project:
              </p>
              <a href="work">
                <span>View all work</span>
                <ArrowIcon focusable={false} />
              </a>
            </div>
            <a className="cs-next__card" href={next.slug}>
              <span className="cs-next__thumb" aria-hidden="true">
                <img
                  src={next.mark.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={next.mark.width}
                  height={next.mark.height}
                />
              </span>
              <span className="cs-next__text">
                <span className="cs-next__title">{next.title}</span>
                <span className="cs-next__tags">{next.disciplines.join(" / ")}</span>
              </span>
              <span className="cs-next__arrow" aria-hidden="true">
                <ArrowIcon focusable={false} />
              </span>
            </a>
          </section>
        </div>
      </aside>
      <div className="cs-split__media">
        <section className="cs-story" aria-label="Project overview" data-ll-section-note="Ambition into impact">
          <GalleryFigure item={project.opening} />
        </section>
        <section className="cs-gallery" id="gallery" aria-label={`${project.title} project gallery`} data-ll-section-note="Visual system">
          {project.gallery.map((row, index) =>
            row.kind === "pair" ? (
              <div key={index} className={`cs-gallery__row cs-gallery__row--pair${ROW_SHAPE[row.shape]}`}>
                <GalleryFigure item={row.left} />
                <GalleryFigure item={row.right} />
              </div>
            ) : (
              <div key={index} className={`cs-gallery__row cs-gallery__row--feature${row.rowClass ? ` ${row.rowClass}` : ""}`}>
                <GalleryFigure item={row.item} />
              </div>
            ),
          )}
        </section>
        <section className="cs-next-panel" aria-label="Next project" data-ll-section-note="Next project">
          <div className="cs-next-panel__head">
            <p data-mk-text="none">Next project</p>
            <a href="work">
              <span>View all work</span>
              <ArrowIcon focusable={false} />
            </a>
          </div>
          <a className="cs-next-panel__link" href={next.slug}>
            <span className="cs-next-panel__media">
              <img
                src={next.panel.src}
                alt=""
                loading="lazy"
                decoding="async"
                width={next.panel.width}
                height={next.panel.height}
              />
            </span>
            <span className="cs-next-panel__foot">
              <span className="cs-next-panel__title">
                <span>{next.title}</span>
                <span aria-hidden="true">{next.title}</span>
              </span>
              <span className="cs-next-panel__tags">{next.disciplines.join(" / ")}</span>
              <span className="cs-next-panel__arrow" aria-hidden="true">
                <ArrowIcon size="md" focusable={false} />
              </span>
            </span>
          </a>
        </section>
      </div>
    </div>
  );
}
