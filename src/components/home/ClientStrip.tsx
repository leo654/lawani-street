import { mediaUrl } from "@/lib/content";
import type { Home } from "@/payload-types";

/** Client logos scrolling across the page (the second copy keeps the loop seamless). */
export default function ClientStrip({ clients }: { clients: Home["clients"] }) {
  const logos = clients?.logos ?? [];
  const list = (copy: boolean) => (
    <ul className="ll-client-strip__logos" aria-hidden={copy ? "true" : undefined}>
      {logos.map((logo, index) => (
        <li key={index}>
          <img
            src={mediaUrl(logo.image)}
            alt={copy ? "" : logo.name}
            width={logo.width}
            height={logo.height}
            loading="lazy"
            decoding="async"
          />
        </li>
      ))}
    </ul>
  );
  return (
    <section className="ll-client-strip" aria-label="Selected client brands">
      <div className="ll-client-strip__marquee">
        <div className="ll-client-strip__track">
          {list(false)}
          {list(true)}
        </div>
      </div>
    </section>
  );
}
