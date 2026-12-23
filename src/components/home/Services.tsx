import Breaks from "@/components/site/Breaks";
import type { Home } from "@/payload-types";
import { ArrowGlyph } from "@/components/site/Glyph";

/** Expertise: intro on the left, the areas and their skills on the right. */
export default function Services({ services }: { services: Home["services"] }) {
  return (
    <section
      className="ll-capabilities ll-skill-sets"
      id="services"
      aria-labelledby="ll-services-title"
      data-ll-section-note={services.sectionNote ?? undefined}
      data-no-scroll-reveal=""
    >
      <div className="ll-skill-sets__layout">
        <aside className="ll-skill-sets__intro">
          <h2 id="ll-services-title" aria-label={services.heading.replace(/\s+/g, " ").trim()}>
            <Breaks text={services.heading} />
          </h2>
          <div className="ll-skill-sets__rule" aria-hidden="true" />
          <p className="ll-skill-sets__eyebrow">{services.eyebrow}</p>
          <p className="ll-skill-sets__copy">
            <Breaks text={services.copy} />
          </p>
          <a className="ll-skill-sets__contact" href={`mailto:${services.email}`} aria-label="Start project with Lawani St">
            <ArrowGlyph className="ll-icon ll-icon--arrow-up-right" direction="up-right" />
          </a>
        </aside>
        <div className="ll-skill-sets__categories" role="group" aria-label="Areas of expertise">
          {(services.categories ?? []).map((category) => (
            <section
              key={category.anchor}
              className="ll-skill-category"
              id={category.anchor}
              aria-labelledby={`${category.anchor}-title`}
              data-skill-category=""
            >
              <h3 id={`${category.anchor}-title`}>
                <span>{category.title}</span>
              </h3>
              <div className="ll-skill-category__content">
                <p className="ll-skill-category__count">{`(${String(category.items.length).padStart(2, "0")})`}</p>
                <ol>
                  {category.items.map((item, index) => (
                    <li key={index}>
                      <button type="button" data-skill-row="" aria-pressed="false">
                        <span>{item}</span>
                        <span>{String(index + 1).padStart(2, "0")}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
