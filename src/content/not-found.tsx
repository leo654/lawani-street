import { getSettings } from "@/lib/content";
import { ArrowGlyph } from "@/components/site/Glyph";

/** The 404 page: ticker and way back home. */
export default async function NotFoundContent() {
  const settings = await getSettings();
  // Each row repeats its phrase; the non-breaking space keeps the loop seamless.
  const a = `${settings.notFound.tickerA} ${settings.notFound.tickerA}\u00a0`;
  const b = `${settings.notFound.tickerB} ${settings.notFound.tickerB}\u00a0`;
  return (
    <>
      <h1 className="ll-visually-hidden">404 Page not found</h1>
      <div className="ll-error-ticker" aria-hidden="true">
        <div className="ll-error-ticker__row">
          <div className="ll-error-ticker__track">
            <span>{a}</span>
            <span>{a}</span>
          </div>
        </div>
        <div className="ll-error-ticker__row ll-error-ticker__row--accent">
          <div className="ll-error-ticker__track">
            <span>{b}</span>
            <span>{b}</span>
          </div>
        </div>
        <div className="ll-error-ticker__row">
          <div className="ll-error-ticker__track">
            <span>{a}</span>
            <span>{a}</span>
          </div>
        </div>
      </div>
      <div className="ll-error-page__content">
        <p>{settings.notFound.message}</p>
        <a className="ll-button ll-button--solid" href="./">
          <span>{settings.notFound.buttonLabel}</span>
          <ArrowGlyph className="ll-icon ll-icon--sm ll-icon--arrow-up-right" direction="up-right" />
        </a>
      </div>
    </>
  );
}
