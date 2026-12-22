import type { CSSProperties } from "react";
import { getCaseReel } from "@/lib/content";
import { ArrowGlyph } from "@/components/site/Glyph";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * "Selected work": a pinned full-screen stage under the About section. The About section lifts
 * away to uncover it, then each case's picture or film wipes up over the last as the page scrolls
 * (src/motion/features/caseReel.ts). Text, pictures and films are set in the Home editor's
 * Selected work tab. With reduced motion the cases are plain full-screen panels.
 */
export default async function CaseReel() {
  const reel = await getCaseReel();
  const { slides } = reel;
  if (!slides.length) return null;
  const total = pad(slides.length);

  return (
    <section
      className="ll-reel"
      id="selected-work"
      aria-labelledby="ll-reel-title"
      data-case-reel=""
      data-mk-text="none"
      data-mk-own-motion=""
      style={{ "--reel-count": slides.length } as CSSProperties}
    >
      {/* Where the stage first shows: the header note switches here, not where the section starts under About. */}
      <div className="ll-reel__note-marker" aria-hidden="true" data-ll-section-note={reel.sectionNote} />
      <div className="ll-reel__stage" data-reel-stage="">
        <h2 className="ll-visually-hidden" id="ll-reel-title">
          {reel.sectionNote}
        </h2>

        <div className="ll-reel__slides">
          {slides.map((slide, index) => {
            const headingId = `ll-reel-case-${slide.slug}-${index}`;
            return (
              <article
                key={`${slide.slug}-${index}`}
                className={`ll-reel__slide${index === 0 ? " is-active" : ""}`}
                aria-labelledby={headingId}
                data-reel-slide=""
              >
                <div className="ll-reel__media" aria-hidden="true">
                  <div className="ll-reel__media-inner" data-reel-media="">
                    {slide.video ? (
                      <video poster={slide.image?.src || undefined} muted loop playsInline preload="none" tabIndex={-1} data-reel-video="">
                        <source src={slide.video.src} type={slide.video.type} />
                      </video>
                    ) : slide.image ? (
                      <img
                        src={slide.image.src}
                        alt=""
                        width={slide.image.width || undefined}
                        height={slide.image.height || undefined}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : null}
                  </div>
                </div>

                <div className="ll-reel__copy" data-reel-copy="">
                  <div className="ll-reel__top">
                    <p className="ll-reel__count" data-reel-line="">
                      <span>{pad(index + 1)}</span>
                      <span className="ll-reel__count-total">/{total}</span>
                    </p>
                    <h3 className="ll-reel__title" id={headingId} data-reel-line="">
                      {slide.title}
                    </h3>
                    {slide.tag ? (
                      <p className="ll-reel__tag" data-reel-line="">
                        {slide.tag}
                      </p>
                    ) : null}
                  </div>

                  <div className="ll-reel__bottom">
                    <p className="ll-reel__statement" data-reel-statement="">
                      {slide.statement}
                    </p>
                    <a className="ll-button ll-reel__cta" href={slide.slug} data-reel-line="">
                      <span>
                        {reel.buttonLabel}
                        <span className="ll-visually-hidden">: {slide.title}</span>
                      </span>
                      <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
                    </a>
                  </div>

                  <a className="ll-reel__card" href={slide.slug} tabIndex={-1} aria-hidden="true" data-reel-card="">
                    <span className="ll-reel__card-text">
                      <span className="ll-reel__card-meta">
                        Case {pad(index + 1)} · {slide.year}
                      </span>
                      <span className="ll-reel__card-title">{slide.title}</span>
                      <span className="ll-reel__card-fields">{slide.fields.slice(0, 2).join(" · ")}</span>
                      <span className="ll-reel__card-link">
                        {reel.cardLabel}
                        <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-right" direction="right" />
                      </span>
                    </span>
                    <span className="ll-reel__card-media">
                      {slide.card ? (
                        <img src={slide.card.src} alt="" width={slide.card.width || undefined} height={slide.card.height || undefined} loading="lazy" decoding="async" />
                      ) : null}
                    </span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <div className="ll-reel__chrome" aria-hidden="true">
          <div className="ll-reel__line">
            <span className="ll-reel__line-fill" data-reel-progress="" />
          </div>
          <p className="ll-reel__label">{reel.label}</p>
          <p className="ll-reel__hint">
            {reel.hint}
            <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-down" direction="down" />
          </p>
        </div>
      </div>
    </section>
  );
}
