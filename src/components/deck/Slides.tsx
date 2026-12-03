import { mediaUrl } from "@/lib/content";
import type { Media, Resume } from "@/payload-types";
import { ArrowGlyph, ChevronGlyph } from "@/components/site/Glyph";

const two = (n: number) => String(n).padStart(2, "0");
const alt = (m: number | Media | null | undefined) => (m && typeof m === "object" ? (m.alt ?? "") : "");

/** Width and height for an <img>: the values entered in the editor, else the picture's own size. */
const size = (m: number | Media | null | undefined, width?: number | null, height?: number | null) => {
  const doc = m && typeof m === "object" ? m : undefined;
  return { width: width ?? doc?.width ?? undefined, height: height ?? doc?.height ?? undefined };
};

const Arrow = () => (
  <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
);

/** Email address with a line-break opportunity after the @. */
const Email = ({ email }: { email: string }) => {
  const [local, domain] = email.split("@");
  return (
    <>
      {`${local}@`}
      <wbr />
      {domain}
    </>
  );
};

const FrameTop = () => (
  <header className="ll-deck-frame__top" aria-hidden="true">
    <span>Lawani St.</span>
    <span>Independent creative studio</span>
  </header>
);

const FrameFoot = ({ index, prev, next, last }: { index: number; prev: string; next: string; last?: boolean }) => (
  <nav className="ll-deck-frame__foot" aria-label="Chapters">
    <a href={`#${prev}`}>
      <span aria-hidden="true">←</span>
      {" Prev"}
    </a>
    <span className="ll-deck-frame__count">
      <b>{two(index)}</b>
      {" / 05"}
    </span>
    <a href={`#${next}`}>
      {last ? "Start again " : "Next "}
      <span aria-hidden="true">{last ? "↺" : "→"}</span>
    </a>
  </nav>
);

type Chapter = Resume["cv"]["chapter"];

/** The chapter menu: one button per slide, with its thumbnail. */
export function DeckChapters({ chapters }: { chapters: Chapter[] }) {
  return (
    <nav className="ll-deck__chapters" id="deck-chapters" aria-label="Resume navigation" aria-hidden="true" inert>
      {chapters.map((c, i) => (
        <button key={i} className={i === 0 ? "is-active" : undefined} type="button" data-deck-target={String(i)} aria-current={i === 0 ? "step" : undefined}>
          <span className="ll-deck__thumb">
            <img src={mediaUrl(c.thumb)} alt="" {...size(c.thumb, c.width, c.height)} loading="lazy" decoding="async" />
          </span>
          <span>{c.label}</span>
          <b>{two(i + 1)}</b>
        </button>
      ))}
    </nav>
  );
}

export function CvSlide({ cv }: { cv: Resume["cv"] }) {
  return (
    <article className="ll-deck-slide ll-deck-slide--resume is-active" data-deck-slide="" id="resume" aria-labelledby="deck-title-01">
      <h1 className="ll-visually-hidden" id="deck-title-01">
        Résumé
      </h1>
      <div className="ll-deck-cv">
        <figure className="ll-deck-cv__profile">
          <h2 className="ll-deck-cv__name">{cv.name}</h2>
          <div className="ll-deck-cv__portrait">
            <img src={mediaUrl(cv.portrait)} alt={alt(cv.portrait)} {...size(cv.portrait, cv.width, cv.height)} loading="lazy" decoding="async" />
          </div>
          <figcaption>
            <address className="ll-deck-cv__contact">
              <a href={`mailto:${cv.email}`}>
                <Email email={cv.email} />
              </a>
              <a href={`tel:${cv.phone.replace(/[^+\d]/g, "")}`}>{cv.phone}</a>
              <a href={cv.linkedinUrl} target="_blank" rel="noopener noreferrer">
                {cv.linkedinLabel}
              </a>
            </address>
          </figcaption>
        </figure>
        <div className="ll-deck-cv__body">
          <header className="ll-deck-cv__intro">
            <h3>{cv.headline}</h3>
            {cv.summary.split(/\n\s*\n/).map((p, i) => (
              <p key={i}>{p.trim()}</p>
            ))}
          </header>
          <section className="ll-deck-cv__section" aria-labelledby="cv-education">
            <h3 id="cv-education">Education</h3>
            <dl>
              {(cv.education ?? []).map((e, i) => (
                <div key={i}>
                  <dt>{e.label}</dt>
                  <dd>
                    <strong>{e.school}</strong>
                    {e.course}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="ll-deck-cv__section" aria-labelledby="cv-skills">
            <h3 id="cv-skills">Skills</h3>
            <dl>
              {(cv.skills ?? []).map((s, i) => (
                <div key={i}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="ll-deck-cv__section" aria-labelledby="cv-experience">
            <h3 id="cv-experience">Experience</h3>
            <dl>
              {(cv.experience ?? []).map((e, i) => (
                <div key={i}>
                  <dt>{e.years}</dt>
                  <dd>{e.role}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <p className="ll-deck-cv__folio" aria-hidden="true">
          <span>01</span>
          {" Résumé"}
        </p>
      </div>
    </article>
  );
}

export function ServicesSlide({ services }: { services: Resume["services"] }) {
  const items = services.items ?? [];
  return (
    <article
      className="ll-deck-slide ll-deck-slide--services"
      data-deck-slide=""
      data-service-shop=""
      id="what-i-do"
      aria-labelledby="deck-title-02"
      aria-hidden="true"
    >
      <FrameTop />
      <header className="ll-service-shop__header">
        <div className="ll-service-shop__brand">
          <h2 id="deck-title-02">{services.heading}</h2>
        </div>
        <nav className="ll-service-shop__tabs ll-deck-kicker" role="tablist" aria-label="Service categories">
          {items.map((s, i) => (
            <button
              key={s.anchor}
              className={i === 0 ? "is-active" : undefined}
              id={`service-tab-${s.anchor}`}
              type="button"
              role="tab"
              aria-selected={i === 0 ? "true" : "false"}
              aria-controls={`service-${s.anchor}`}
              data-service-tab={String(i)}
              data-service-name={s.name}
              tabIndex={i === 0 ? undefined : -1}
            >
              <span className="ll-service-shop__tab-no" aria-hidden="true">
                {two(i + 1)}
              </span>
              {s.name}
            </button>
          ))}
        </nav>
      </header>
      <div className="ll-service-shop__panels">
        {items.map((s, i) => {
          const first = s.engagements?.[0];
          const short = s.anchor.charAt(0).toUpperCase() + s.anchor.slice(1);
          return (
            <section
              key={s.anchor}
              className={`ll-service-product${i === 0 ? " is-active" : ""}`}
              id={`service-${s.anchor}`}
              role="tabpanel"
              aria-labelledby={`service-tab-${s.anchor}`}
              data-service-panel={String(i)}
              hidden={i !== 0}
            >
              <div className="ll-service-product__copy">
                <p className="ll-deck-kicker">{s.kicker}</p>
                <h3>{s.name}</h3>
                <p className="ll-service-product__line">{s.line}</p>
                <p className="ll-service-product__description">{s.description}</p>
              </div>
              <figure className="ll-service-product__visual">
                <img src={mediaUrl(s.image)} alt={alt(s.image)} {...size(s.image, s.width, s.height)} loading="lazy" decoding="async" />
                <figcaption aria-hidden="true">{`${two(i + 1)} / ${two(items.length)}`}</figcaption>
              </figure>
              <aside className="ll-service-product__buy">
                <label className="ll-service-product__select">
                  <span>Engagement</span>
                  <span className="ll-service-product__select-control">
                    <select aria-label={`${short} engagement`} data-service-engagement="">
                      {(s.engagements ?? []).map((e) => (
                        <option key={e.label} data-reason={e.reason}>
                          {e.label}
                        </option>
                      ))}
                    </select>
                    <ChevronGlyph className="ll-icon ll-icon--sm ll-service-product__select-icon" />
                  </span>
                </label>
                <a
                  className="ll-service-product__cta"
                  href={first ? `contact?reason=${encodeURIComponent(first.reason)}&brief=${encodeURIComponent(first.label)}` : "contact"}
                  data-service-brief=""
                >
                  {"Add to brief "}
                  <Arrow />
                </a>
                <div className="ll-service-product__details">
                  {[
                    ["What’s included", s.included],
                    ["How it works", s.process],
                    ["Best for", s.bestFor],
                  ].map(([summary, text]) => (
                    <details key={summary}>
                      <summary>{summary}</summary>
                      <p>{text}</p>
                    </details>
                  ))}
                </div>
              </aside>
            </section>
          );
        })}
      </div>
      <button className="ll-service-shop__arrow ll-service-shop__arrow--previous" type="button" data-service-previous="" aria-label="Previous service">
        <ArrowGlyph className="ll-icon ll-icon--arrow-left" direction="left" />
      </button>
      <button className="ll-service-shop__arrow ll-service-shop__arrow--next" type="button" data-service-next="" aria-label="Next service">
        <ArrowGlyph className="ll-icon ll-icon--arrow-right" direction="right" />
      </button>
      <FrameFoot index={2} prev="resume" next="my-vibe" />
    </article>
  );
}

export function VibeSlide({ vibe }: { vibe: Resume["vibe"] }) {
  return (
    <article className="ll-deck-slide ll-deck-slide--vibe" data-deck-slide="" id="my-vibe" aria-labelledby="deck-title-03" aria-hidden="true">
      <FrameTop />
      <div className="ll-deck-slide__vibe-copy">
        <h2 id="deck-title-03">{vibe.heading}</h2>
        <p>{vibe.text}</p>
      </div>
      <div className="ll-deck-vibe-grid" role="group" aria-label="Visual moodboard">
        {(vibe.tiles ?? []).map((t, i) => (
          <figure key={i}>
            <figcaption>{two(i + 1)}</figcaption>
            {t.kind === "video" ? (
              <video autoPlay muted loop playsInline preload="metadata" poster={mediaUrl(t.poster) || undefined}>
                <source src={mediaUrl(t.media)} type="video/mp4" />
              </video>
            ) : (
              <img src={mediaUrl(t.media)} alt={t.alt ?? alt(t.media)} {...size(t.media, t.width, t.height)} loading="lazy" decoding="async" />
            )}
          </figure>
        ))}
      </div>
      <FrameFoot index={3} prev="what-i-do" next="the-work" />
    </article>
  );
}

export function ThoughtsSlide({ thoughts }: { thoughts: Resume["thoughts"] }) {
  return (
    <article className="ll-deck-slide ll-deck-slide--work" data-deck-slide="" id="the-work" aria-labelledby="deck-title-04" aria-hidden="true">
      <FrameTop />
      <section className="ll-culture-board" aria-labelledby="deck-title-04">
        <div className="ll-culture-board__heading">
          <h2 id="deck-title-04">{thoughts.heading}</h2>
          <p className="ll-culture-board__topics">
            {(thoughts.topics ?? []).map((t) => (
              <span key={t}>{t}</span>
            ))}
          </p>
        </div>
        <div className="ll-culture-board__projects" data-deck-load-images="">
          {(thoughts.cards ?? []).map((c) => (
            <article key={c.slug} className="ll-culture-card">
              <a className="ll-culture-card__image" href={c.slug} aria-label={`View ${c.title}`}>
                <img src={mediaUrl(c.image)} alt={c.alt ?? alt(c.image)} {...size(c.image, c.width, c.height)} loading="lazy" decoding="async" />
              </a>
              <h3>{c.title}</h3>
              <p className="ll-culture-card__copy">{c.copy}</p>
              <div className="ll-culture-card__actions">
                <a className="ll-culture-card__read" href={c.slug}>
                  {"Read more"}
                  <Arrow />
                </a>
                <button className="ll-culture-card__share" type="button" data-culture-share={`${c.slug}.html`} aria-label={`Share ${c.title}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="18" cy="5" r="3" />
                    <circle cx="6" cy="12" r="3" />
                    <circle cx="18" cy="19" r="3" />
                    <path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4" />
                  </svg>
                </button>
              </div>
            </article>
          ))}
        </div>
        <span className="ll-culture-board__share-status ll-visually-hidden" aria-live="polite" data-culture-share-status="" />
      </section>
      <FrameFoot index={4} prev="my-vibe" next="lets-talk" />
    </article>
  );
}

export function TalkSlide({ talk, cv }: { talk: Resume["talk"]; cv: Resume["cv"] }) {
  return (
    <article className="ll-deck-slide ll-deck-slide--contact" data-deck-slide="" id="lets-talk" aria-labelledby="deck-title-05" aria-hidden="true">
      <FrameTop />
      <section className="ll-world-clock" data-world-clock="">
        <div className="ll-talk">
          <h2 id="deck-title-05">{talk.heading}</h2>
          <p className="ll-talk__lead">{talk.lead}</p>
        </div>
        <div className="ll-talk__cta">
          <a className="ll-talk__email" href={`mailto:${cv.email}`}>
            <Email email={cv.email} />
          </a>
          <div className="ll-talk__actions">
            <a className="ll-button ll-talk__primary" href="contact">
              <span>Start a brief</span>
              <Arrow />
            </a>
            <a className="ll-button" href={cv.linkedinUrl} target="_blank" rel="noopener noreferrer">
              <span>LinkedIn</span>
              <Arrow />
            </a>
          </div>
        </div>
        <div className="ll-world-clock__hero">
          <span className="ll-world-clock__time" data-clock-main="" aria-label="Current time in London" />
          <p className="ll-world-clock__label">London · Now</p>
          <div className="ll-world-clock__meta">
            <span data-clock-date="" />
            <div className="ll-world-clock__format" role="group" aria-label="Clock format">
              <button type="button" data-clock-format="12" aria-pressed="false">
                12h
              </button>
              <button type="button" data-clock-format="24" aria-pressed="true">
                24h
              </button>
            </div>
          </div>
        </div>
        <div className="ll-world-clock__cities" aria-label="Current local times">
          {(talk.cities ?? []).map((c) => (
            <article key={c.timeZone} className="ll-world-clock__city" data-clock-city="" data-time-zone={c.timeZone}>
              <div>
                <h3>{c.name}</h3>
                <span data-clock-offset="" />
              </div>
              <div>
                <time data-clock-time="" />
                <span className="ll-world-clock__daypart">
                  <span data-clock-icon="" aria-hidden="true" />
                  <span data-clock-period="" />
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
      <FrameFoot index={5} prev="the-work" next="resume" last />
    </article>
  );
}
