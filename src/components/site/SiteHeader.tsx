import { getBranding, getSettings, mediaUrl } from "@/lib/content";
import SoundToggle from "./SoundToggle";

type Props = {
  /** Short line beside the logo, e.g. "Cases with teeth". */
  note: string;
  /** Button on the right of the header: the résumé deck (home) or a booking link (work). */
  contact?: "deck" | "booking";
  /** Sound toggle (home only). */
  sound?: boolean;
  /** Keep a project title in the header instead of swapping it for section labels while scrolling. */
  staticNote?: boolean;
};

const contactLink = (contact: "deck" | "booking", bookingUrl: string) =>
  contact === "deck"
    ? { label: "Meet the designer", link: { href: "pitchdeck", "data-ll-pitchdeck-open": "" } }
    : { label: "Get in touch", link: { href: bookingUrl, target: "_blank", rel: "noopener noreferrer" } };

/** The floating header: logo, page note and menu button, plus the optional contact and sound docks. */
export default async function SiteHeader({ note, contact, sound = false, staticNote = false }: Props) {
  const [settings, branding] = await Promise.all([getSettings(), getBranding()]);
  const dock = contact ? contactLink(contact, settings.bookingUrl) : undefined;
  return (
    <header className={`ll-floating-header${sound && contact === "deck" ? " ll-floating-header--home" : ""}`} data-ll-header="">
      <div className="ll-nav-dock">
        <a className="ll-nav-dock__brand ll-button ll-button--square" href="./" aria-label="Lawani St home">
          {branding.logo ? <img src={mediaUrl(branding.logo)} alt="" width={48} height={48} /> : <span aria-hidden="true">L</span>}
        </a>
        <p className="ll-nav-dock__note" data-ll-nav-note="" data-ll-note-static={staticNote ? "" : undefined}>
          {note}
        </p>
        <button
          className="ll-nav-toggle ll-button ll-button--square"
          type="button"
          aria-controls="ll-mobile-menu"
          aria-expanded="false"
          aria-label="Open navigation"
          data-ll-menu-toggle=""
        >
          <span className="ll-nav-toggle__lines" aria-hidden="true">
            <i className="ll-nav-toggle__line ll-nav-toggle__line--1" />
            <i className="ll-nav-toggle__line ll-nav-toggle__line--2" />
            <i className="ll-nav-toggle__line ll-nav-toggle__line--3" />
          </span>
          <span className="ll-visually-hidden" data-ll-menu-label="">
            Menu
          </span>
        </button>
      </div>
      {dock && (
        <div className="ll-contact-dock">
          <a className="ll-contact-dock__primary ll-button ll-button--media" {...dock.link}>
            <span className="ll-contact-dock__portrait">
              <img src={mediaUrl(branding.contactPortrait) || "assets/site/shared/images/me-BaibXmoJ.webp"} alt="" width="500" height="594" />
            </span>
            <span>{dock.label}</span>
          </a>
        </div>
      )}
      {sound && <SoundToggle />}
    </header>
  );
}
