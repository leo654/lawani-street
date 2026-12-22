import { getBranding, mediaUrl } from "@/lib/content";
import InquiriesLink from "./InquiriesLink";
import SoundToggle from "./SoundToggle";

type Props = {
  /** Short line beside the logo, e.g. "Cases with teeth". */
  note: string;
  /**
   * Where the Inquiries link sits: top left, or (case studies, whose project panel fills the left
   * column) beside the sound control on the right.
   */
  inquiriesSide?: "left" | "right";
  /** The contact page: the Inquiries link marks itself as the current page. */
  contactPage?: boolean;
  /** Sound toggle: on every page by default, since the click sound plays everywhere. */
  sound?: boolean;
  /** Keep a project title in the header instead of swapping it for section labels while scrolling. */
  staticNote?: boolean;
};

/** The floating header: logo, page note and menu button, the Inquiries link and the sound control. */
export default async function SiteHeader({ note, inquiriesSide = "left", contactPage = false, sound = true, staticNote = false }: Props) {
  const branding = await getBranding();
  const portrait = mediaUrl(branding.contactPortrait) || "assets/site/shared/images/me-BaibXmoJ.webp";
  return (
    <header className="ll-floating-header" data-ll-header="" data-ll-inquiries-side={inquiriesSide}>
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
      <InquiriesLink portrait={portrait} current={contactPage} />
      {sound && <SoundToggle />}
    </header>
  );
}
