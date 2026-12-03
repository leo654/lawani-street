import type { GalleryItem } from "@/lib/content";
import TyolLogo from "./TyolLogo";

/** One picture, video, embedded animation or built-in animation in a case study. */
export default function GalleryFigure({ item }: { item: GalleryItem }) {
  switch (item.kind) {
    case "video":
      return (
        <figure className="cs-story__media ll-reveal">
          <video
            data-lazy-video=""
            width={item.width}
            height={item.height}
            loop
            muted
            playsInline
            poster={item.poster}
            preload={item.preload}
          >
            <source src={item.src} type={item.type} />
          </video>
        </figure>
      );
    case "embed":
      return (
        <figure className={item.figureClass}>
          <iframe src={item.src} title={item.title} loading="lazy" scrolling="no" />
        </figure>
      );
    case "component":
      return (
        <figure>
          <TyolLogo />
        </figure>
      );
    default:
      return (
        <figure className={item.figureClass}>
          <img
            src={item.image.src}
            alt={item.image.alt}
            loading={item.loading}
            decoding="async"
            fetchPriority={item.fetchPriority}
            width={item.image.width}
            height={item.image.height}
          />
        </figure>
      );
  }
}
