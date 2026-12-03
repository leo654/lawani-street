/** The showreel video under the home hero. */
import { mediaUrl } from "@/lib/content";
import type { Home } from "@/payload-types";

export default function Showreel({ hero }: { hero: Home["hero"] }) {
  return (
    <section
      className="ll-hero-showreel"
      role="dialog"
      aria-modal="true"
      aria-label="Hero showreel"
      aria-hidden="true"
      data-ll-hero-showreel=""
      inert
    >
      <video className="ll-hero-showreel__video" playsInline preload="none" data-ll-hero-showreel-video="">
        <source src={mediaUrl(hero.showreel)} type="video/mp4" />
      </video>
      <button
        className="ll-hero-showreel__close"
        type="button"
        aria-label="Close hero showreel"
        data-ll-hero-close=""
      >
        <span>Close</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
      <div className="ll-hero-showreel__controls">
        <label className="ll-hero-showreel__seek" aria-label="Seek video">
          <input type="range" min="0" max="1000" defaultValue="0" step="1" data-ll-hero-seek="" />
          <i data-ll-hero-progress="" />
        </label>
        <div className="ll-hero-showreel__control-row">
          <button type="button" data-ll-hero-play="">
            Pause
          </button>
          <p>
            <span>{"[ "}</span>
            <time data-ll-hero-current="">0:00</time>
            <span>{" ] "}</span>
            <time data-ll-hero-duration="">0:00</time>
          </p>
          <button type="button" data-ll-hero-mute="">
            Mute
          </button>
        </div>
      </div>
    </section>
  );
}
