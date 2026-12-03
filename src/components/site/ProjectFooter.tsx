import { getSettings } from "@/lib/content";
import { ArrowGlyph } from "@/components/site/Glyph";

/** The footer at the end of case studies and the work page. */
export default async function ProjectFooter({ utilityId = "project-footer-navigation" }: { utilityId?: string }) {
  const settings = await getSettings();
  const year = new Date().getFullYear();
  return (
    <footer className="cs-footer" id="project-contact" data-ll-section-note="Start a conversation">
      <div className="cs-footer__main">
        <div className="cs-footer__lead">
          <h2>{settings.footer.heading}</h2>
          <a
            className="cs-footer__contact-card ll-button ll-button--media"
            href={`mailto:${settings.email}`}
          >
            <span className="cs-footer__portrait">
              <img
                src="assets/site/shared/images/me-BaibXmoJ.webp"
                alt=""
                width="500"
                height="594"
                loading="lazy"
                decoding="async"
              />
            </span>
            <span>Send direct mail</span>
          </a>
        </div>
        <div className="cs-footer__contact">
          <p className="cs-footer__label">{settings.footer.label}</p>
          <p className="cs-footer__copy">{settings.footer.copy}</p>
          <div className="cs-footer__actions">
            <a className="ll-button ll-tactile-control" href="contact">
              <span>Start project</span>
              <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
            </a>
            <a
              className="ll-button ll-tactile-control"
              href={settings.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Schedule call</span>
              <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
            </a>
          </div>
        </div>
      </div>
      <div className="ll-footer__utility" id={utilityId}>
        <nav className="ll-footer__social-links" aria-label="Social media and booking">
          <a
            href={settings.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
          >
            <svg
              className="ll-footer__instagram-icon"
              viewBox="0 0 2200 2200"
              aria-hidden="true"
              focusable="false"
            >
              <path
                fillRule="evenodd"
                d="M1528.1,294H666.9C445,294,265,474,265,695.9v861.2C265,1779,445,1959,666.9,1959h861.2   c221.9,0,401.9-180,401.9-401.9V695.9C1930,474,1750,294,1528.1,294z M1786.5,1528.4c0,158.5-128.6,287.1-287.1,287.1H695.6   c-158.5,0-287.1-128.6-287.1-287.1V724.6c0-158.5,128.6-287.1,287.1-287.1h803.8c158.5,0,287.1,128.6,287.1,287.1V1528.4z"
              />
              <path
                fillRule="evenodd"
                d="M1097.5,695.9c-237.7,0-430.6,192.9-430.6,430.6c0,237.7,192.9,430.6,430.6,430.6s430.6-192.9,430.6-430.6   C1528.1,888.8,1335.2,695.9,1097.5,695.9z M1097.5,1413.6c-158.2,0-287.1-128.9-287.1-287.1s128.9-287.1,287.1-287.1   s287.1,128.9,287.1,287.1S1255.7,1413.6,1097.5,1413.6z"
              />
              <circle className="st0" cx="1556.8" cy="667.2" r="86.1" />
            </svg>
            <span>Instagram</span>
          </a>
          <a
            href={settings.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
          >
            <svg
              className="ll-footer__linkedin-icon"
              viewBox="0 0 2200 2200"
              aria-hidden="true"
              focusable="false"
            >
              <path
                className="ll-footer__linkedin-bg"
                fillRule="evenodd"
                d="M1530.6,309.6H669.4c-222.1,0-401.9,179.8-401.9,401.9v861.3c0,222.1,179.8,401.9,401.9,401.9h861.3  c222.1,0,401.9-179.8,401.9-401.9V711.5C1932.5,490.2,1752.7,309.6,1530.6,309.6z M1788.7,1544c0,158.2-128.6,286.8-286.8,286.8  H698.1c-158.2,0-286.8-128.6-286.8-286.8V740.2c0-158.2,128.6-286.8,286.8-286.8h803.7c158.2,0,286.8,128.6,286.8,286.8V1544z"
              />
              <rect x="686.6" y="987.1" width="178.2" height="555.3" className="ll-footer__linkedin-glyph" />
              <path
                className="ll-footer__linkedin-glyph"
                fillRule="evenodd"
                d="M1333.2,1005.2c-0.9-0.3-1.8-0.7-2.7-1c-25.8-9.6-53.3-15.6-81.9-17.3c-1.1-0.1-2.1-0.1-3.2-0.2c-0.1,0-0.2,0-0.2,0   c-2.4-0.1-4.7-0.2-7.1-0.3c-2.5-0.1-4.9-0.1-7.4-0.1c-2.5,0-5,0-7.4,0.1c-2.4,0.1-4.8,0.2-7.1,0.3c-0.1,0-0.2,0-0.2,0   c-1.1,0-2.1,0.1-3.2,0.2c-28.7,1.8-56.2,7.8-81.9,17.3c-0.8,0.3-1.6,0.6-2.4,0.9c-108.4,41.4-185.3,146.5-185.3,268.8v267.6h178.2   v-267.6c0-60.7,48.7-109.5,109.5-109.5c30.4,0,57.7,12.2,77.5,32c10.5,10.5,18.9,23.2,24.4,37.3c0.3,0.8,0.6,1.7,1,2.5   c0.6,1.7,1.2,3.4,1.7,5.1c1.3,4.3,2.4,8.7,3.2,13.2c0.5,2.7,0.9,5.4,1.1,8.2c0.4,3.7,0.6,7.4,0.6,11.2v267.6h178.2v-267.6   C1518.2,1151.7,1441.4,1046.7,1333.2,1005.2z"
              />
              <circle cx="775.3" cy="836.1" r="93.5" className="ll-footer__linkedin-glyph" />
            </svg>
            <span>LinkedIn</span>
          </a>
          <a
            href={settings.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Book a 30-minute call"
          >
            <svg
              className="ll-footer__calendar-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M5 5h12a1.5 1.5 0 0 1 1.5 1.5v5M8 3v4M14 3v4M5 9h12" />
              <circle cx="17" cy="17" r="4.5" />
              <path d="M17 14.8v2.4l1.5 1" />
            </svg>
            <span>Book a 30-minute call</span>
          </a>
        </nav>
        <nav aria-label="Legal">
          <a href="privacy">Privacy Policy</a>
          <a href="privacy#cookie-settings">Cookie Preferences</a>
        </nav>
        <p>{`© ${year} Lawani St.`}</p>
        <a className="ll-footer__credits" href="./#about">
          Credits
        </a>
        <a className="ll-footer__back-to-top" href="#top" aria-label="Scroll to top">
          <ArrowGlyph className="ll-icon ll-icon--arrow-up" direction="up" />
        </a>
      </div>
    </footer>
  );
}
