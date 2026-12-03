import { mediaUrl } from "@/lib/content";
import type { Home } from "@/payload-types";
import { ArrowGlyph } from "@/components/site/Glyph";
import { CupSlot } from "@/three/lazy";

/** About: pictures and videos on one side (with the 3D cup), the short bio and résumé link on the other. */
export default function Manifesto({ about }: { about: Home["about"] }) {
  const video = (v: Home["about"]["avatar"], extra: { tabIndex?: number; label?: boolean } = {}) => (
    <video
      src={mediaUrl(v.file)}
      poster={mediaUrl(v.poster) || undefined}
      width={v.width ?? undefined}
      height={v.height ?? undefined}
      data-lazy-autoplay=""
      muted
      loop
      playsInline
      preload="none"
      tabIndex={extra.tabIndex}
      aria-label={extra.label ? ((v as { label?: string | null }).label ?? undefined) : undefined}
    />
  );
  const photo = typeof about.photo.image === "object" ? about.photo.image : undefined;
  return (
    <section className="ll-manifesto" id="how-i-work" aria-labelledby="ll-manifesto-title" data-ll-section-note={about.sectionNote ?? undefined}>
      <p className="ll-label" id="about">
        {about.label}
      </p>
      <div className="ll-manifesto__grid">
        <div className="ll-manifesto__visual ll-reveal">
          <div className="ll-manifesto__studio">
            <div className="ll-manifesto__gallery">
              <figure>
                <img
                  src={mediaUrl(about.photo.image)}
                  alt={photo?.alt ?? ""}
                  width={about.photo.width ?? photo?.width ?? undefined}
                  height={about.photo.height ?? photo?.height ?? undefined}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <figure>{video(about.avatar, { label: true })}</figure>
              <div
                className="ll-cup ll-manifesto__cup"
                data-cup-3d=""
                data-cup-sleeve={`${about.cup.sleeveTop}|${about.cup.sleeveBottom}`}
                role="img"
                aria-label={about.cup.label}
              >
                <canvas className="ll-cup__canvas" aria-hidden="true" />
                <CupSlot />
              </div>
              <figure className="ll-manifesto__swatch" aria-hidden="true">
                {video(about.swatch, { tabIndex: -1 })}
              </figure>
            </div>
          </div>
          <figure className="ll-manifesto__portrait">{video(about.portrait, { label: true })}</figure>
        </div>
        <div className="ll-manifesto__content">
          <h2 id="ll-manifesto-title">{about.heading}</h2>
          <div className="ll-manifesto__copy ll-reveal">
            {about.text.split(/\n\s*\n/).map((paragraph, index) => (
              <p key={index}>{paragraph.trim()}</p>
            ))}
            <a className="ll-action-link ll-button" href="pitchdeck">
              <span>{about.resumeLabel}</span>
              <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
