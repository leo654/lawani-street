import { CvSlide, DeckChapters, ServicesSlide, TalkSlide, ThoughtsSlide, VibeSlide } from "@/components/deck/Slides";
import { getResume } from "@/lib/content";
import BodyClass from "@/components/site/BodyClass";

/** The résumé deck: chapter menu and slides, from the "Résumé deck" content. */
export default async function PitchDeck() {
  const { cv, services, vibe, thoughts, talk } = await getResume();
  return (
    <>
      <BodyClass name="ll-pitch-page ll-deck-page" />
      <main className="ll-deck" id="main-content" data-deck="" data-page="ll-pitch-page ll-deck-page">
        <div className="ll-deck__backdrop" aria-hidden="true" />
        <aside className="ll-deck__rail" data-deck-rail="" aria-label="Resume chapters">
          <button
            className="ll-deck__menu-toggle"
            type="button"
            aria-expanded="false"
            aria-controls="deck-chapters"
            data-deck-menu=""
          >
            <svg className="ll-deck__menu-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 7h14" />
              <path d="M5 12h14" />
              <path d="M5 17h14" />
            </svg>
            <span className="ll-visually-hidden" data-deck-menu-label="">
              Open chapters
            </span>
          </button>
          <DeckChapters chapters={[cv.chapter, services.chapter, vibe.chapter, thoughts.chapter, talk.chapter]} />
        </aside>
        <section className="ll-deck__stage" id="deck-stage" tabIndex={-1} aria-label="Resume content">
          <a className="ll-deck__close" href="./" aria-label="Close resume">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </a>
          <div className="ll-deck__slides">
            <CvSlide cv={cv} />
            <ServicesSlide services={services} />
            <VibeSlide vibe={vibe} />
            <ThoughtsSlide thoughts={thoughts} />
            <TalkSlide talk={talk} cv={cv} />
          </div>
          <div className="ll-deck__mobile-meta" aria-hidden="true">
            {" "}
            <span>Independent creative studio</span> <span>London / everywhere</span>{" "}
          </div>
        </section>
      </main>
      <noscript
        dangerouslySetInnerHTML={{
          __html: '<p class="ll-deck__noscript">Enable JavaScript to navigate the resume.</p>',
        }}
      />
    </>
  );
}
