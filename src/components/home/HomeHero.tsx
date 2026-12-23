import { mediaUrl } from "@/lib/content";
import type { Home } from "@/payload-types";

/** Opening of the home page: background video, title, studio stats and social links. */
export default function HomeHero({ hero }: { hero: Home["hero"] }) {
  return (
    <section className="ll-hero ll-home-hero" aria-labelledby="ll-hero-title" data-ll-home-hero="" data-ll-section-note={hero.sectionNote ?? undefined}>
      <button className="ll-home-hero__media" type="button" aria-label="Open hero showreel" data-ll-hero-open="">
        <video data-ll-hero-video="" poster={mediaUrl(hero.poster) || undefined} preload="metadata" muted loop playsInline>
          <source src={mediaUrl(hero.video)} type="video/mp4" />
        </video>
      </button>
      <div className="ll-home-hero__wash" aria-hidden="true" />
      <div className="ll-home-hero__content">
        <div className="ll-home-hero__message">
          <h1 id="ll-hero-title">
            {hero.titleLines.map((line, index) => (
              <span key={index}>{line}</span>
            ))}
          </h1>
        </div>
        <div className="ll-home-hero__rail" aria-label="Portfolio information">
          <span className="ll-home-hero__rail-line" aria-hidden="true" />
          <span className="ll-home-hero__stat">{hero.stat}</span>
          <time dateTime="" data-ll-clock="">
            00 : 00 : 00
          </time>
          <div className="ll-home-hero__rail-actions">
            <span className="ll-home-hero__follow">{hero.followLabel}</span>
            {(hero.socials ?? []).map((social) => (
              <a
                key={social.url}
                className={`ll-home-hero__social-link ll-home-hero__social-link--${social.network}`}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {social.label}
              </a>
            ))}
          </div>
          <a className="ll-home-hero__scroll-cue" href="#work" aria-label="Scroll to featured work">
            <svg viewBox="0 0 16 13" aria-hidden="true" focusable="false">
              <path d="M0 0h16L8 13z" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
