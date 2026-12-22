import { getContact, getSettings } from "@/lib/content";
import { ArrowGlyph } from "@/components/site/Glyph";

/** The contact page: intro and project enquiry form. */
export default async function ContactContent() {
  const [settings, contact] = await Promise.all([getSettings(), getContact()]);
  return (
    <section className="contact-layout" aria-labelledby="contact-title">
      <div className="contact-card">
        <header className="contact-intro">
          <p className="contact-kicker">{contact.kicker}</p>
          <h1 id="contact-title">{contact.heading}</h1>
          <p className="contact-email-alternative">
            {contact.emailIntro}<a href={`mailto:${settings.email}`}>{settings.email}</a>
          </p>
        </header>
        <form
          className="contact-form"
          action={`mailto:${settings.email}`}
          method="post"
          encType="text/plain"
          data-project-form=""
          data-submit-mode="email"
          data-recipient={settings.email}
        >
          <noscript
            dangerouslySetInnerHTML={{
              __html:
                '\n            <p class="contact-form__status" role="status">\n              JavaScript is unavailable. <a href="mailto:' + settings.email + '?subject=Start%20a%20project">Email me directly</a> to start a project.\n            </p>\n          ',
            }}
          />
          <div className="contact-form__honeypot" aria-hidden="true">
            <label htmlFor="contactWebsite">Leave this field empty</label>
            <input type="text" id="contactWebsite" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="contact-form__grid">
            <div className="contact-form__field">
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                name="name"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                placeholder="Your full name"
              />
            </div>
            <div className="contact-form__field">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                required
                maxLength={254}
                autoComplete="email"
                inputMode="email"
                placeholder="name@company.com"
              />
            </div>
            <div className="contact-form__field">
              <label htmlFor="phone">Phone</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                maxLength={40}
                autoComplete="tel"
                placeholder="Optional"
              />
            </div>
            <div className="contact-form__field">
              <label id="reason-label">Reason</label>
              <select
                defaultValue=""
                className="contact-form__native-select"
                id="reason"
                name="reason"
                tabIndex={-1}
                aria-hidden="true"
              >
                <option value="" disabled>
                  Select a project type
                </option>
                {contact.projectTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
              <div className="contact-form__select" data-contact-select="">
                <button
                  className="contact-form__select-trigger"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded="false"
                  aria-controls="reason-options"
                  aria-labelledby="reason-label reason-value"
                  data-select-trigger=""
                >
                  <span id="reason-value" data-select-value="">
                    Select a project type
                  </span>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </button>
                <div
                  className="contact-form__select-menu"
                  id="reason-options"
                  role="listbox"
                  aria-labelledby="reason-label"
                  hidden
                >
                  {contact.projectTypes.map((type, index) => (
                    <button
                      key={type}
                      className="contact-form__select-option"
                      type="button"
                      role="option"
                      aria-selected="false"
                      tabIndex={-1}
                      data-select-option={type}
                    >
                      <span>{type}</span>
                      <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="contact-form__field contact-form__field--wide">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                name="message"
                required
                minLength={10}
                maxLength={4000}
                rows={2}
                placeholder="A few words about the project"
              />
            </div>
          </div>
          <div className="contact-form__footer">
            <div className="contact-form__actions">
              <button className="contact-form__submit ll-button ll-button--solid" type="submit">
                <span>{contact.submitLabel}</span>
                <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
              </button>
              <p>{contact.reassurance}</p>
            </div>
            <p className="contact-form__privacy">
              {`${contact.privacyNote} `}
              <a href="privacy">Privacy policy</a>
            </p>
          </div>
          <p
            className="contact-form__status"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-form-status=""
          />
        </form>
      </div>
    </section>
  );
}
