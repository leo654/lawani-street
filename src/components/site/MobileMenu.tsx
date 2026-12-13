import { getHome, getSettings } from "@/lib/content";

type Props = {
  /** The page the menu is on: links to the same page jump within it, and the current page is marked. */
  current?: "home" | "work" | "contact";
};

/** The full-screen menu opened from the header's menu button. */
export default async function MobileMenu({ current }: Props) {
  const [settings, home] = await Promise.all([getSettings(), getHome()]);
  const bookingUrl = settings.bookingUrl;
  const services = (home.services.categories ?? []).map((c) => ({ id: c.anchor, label: c.title }));
  const onContact = current === "contact" ? { "aria-current": "page" as const } : {};
  return (
    <div className="ll-mobile-menu" id="ll-mobile-menu" aria-hidden="true" inert data-ll-mobile-menu="">
      <nav className="ll-mobile-menu__nav" aria-label="Site navigation">
        <a className="ll-menu-row" href={current === "work" ? "#main-content" : "work"}>
          <span>Work</span>
        </a>
        <div className="ll-menu-group">
          <button
            className="ll-menu-row ll-menu-group__toggle"
            type="button"
            aria-expanded="false"
            aria-controls="ll-menu-services"
            data-ll-submenu-toggle=""
          >
            <span>Expertise</span>
            <span className="ll-menu-group__plus" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
          <div className="ll-menu-group__items" id="ll-menu-services" aria-hidden="true" inert data-ll-submenu="">
            <div>
              {services.map((service, index) => (
                <a key={service.id} href={`${current === "home" ? "" : "./"}#${service.id}`}>
                  <span>{service.label}</span>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
        <a className="ll-menu-row" href="contact" {...onContact}>
          <span>Contact</span>
        </a>
      </nav>
      <div className="ll-mobile-menu__actions">
        <a className="ll-mobile-menu__pitch ll-button" href="pitchdeck">
          Resume
        </a>
        <div>
          <a
            className="ll-mobile-menu__cta ll-button"
            href={bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Schedule call
          </a>
          <a className="ll-mobile-menu__cta ll-button" href="contact" {...onContact}>
            Start project
          </a>
        </div>
      </div>
    </div>
  );
}
