"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "@/motion/gsap";
import { reducedMotion } from "@/motion/runtime";

const CONSENT_KEY = "lawani-cookie-consent";
const CONSENT_VERSION = "2";

type Choice = { analytics: boolean; marketing: boolean };

function readConsent(): Choice | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const consent = JSON.parse(raw);
    if (consent.version !== CONSENT_VERSION || typeof consent.analytics !== "boolean" || typeof consent.marketing !== "boolean") return null;
    return consent;
  } catch (error) {
    console.error("Unable to read cookie preferences:", error);
    return null;
  }
}

function storeConsent(choice: Choice): boolean {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ version: CONSENT_VERSION, necessary: true, ...choice, timestamp: Date.now() }));
    return true;
  } catch (error) {
    console.error("Unable to save cookie preferences:", error);
    return false;
  }
}

/** Where the banner runs: not inside the résumé overlay's frame, and not on the 404 page. */
type Environment = { enabled: boolean; split: boolean };
let environment: Environment | null = null;
const clientEnvironment = () =>
  (environment ??= {
    enabled: window.self === window.top && !document.querySelector("main[data-page~='ll-error-page']"),
    split: !reducedMotion(),
  });
const noSubscription = () => () => {};

/** Text split into masked words for the banner's rise-in (plain text when motion is reduced). */
function Words({ text, split }: { text: string; split: boolean }) {
  if (!split) return <>{text}</>;
  return (
    <>
      {(text.match(/\s+|[^\s]+/g) ?? []).map((part, index) =>
        /^\s+$/.test(part) ? (
          <Fragment key={index}>{part}</Fragment>
        ) : (
          <span className="cookie-consent__word" key={index}>
            <span className="cookie-consent__word-content">{part}</span>
          </span>
        ),
      )}
    </>
  );
}

/**
 * The cookie banner. Analytics and marketing stay off unless the visitor opts in; the choice is kept
 * in this browser only. On the privacy page it opens from the "Cookie settings" links instead.
 */
export default function CookieConsent() {
  const env = useSyncExternalStore(noSubscription, clientEnvironment, () => null);
  const enabled = Boolean(env?.enabled);
  const split = Boolean(env?.split);
  const [open, setOpen] = useState(false);
  const [manage, setManage] = useState(false);
  const [choice, setChoice] = useState<Choice>({ analytics: false, marketing: false });
  const [error, setError] = useState(false);
  const [opened, setOpened] = useState(0);
  const dialogRef = useRef<HTMLElement>(null);
  const manageRef = useRef<HTMLButtonElement>(null);

  const show = useCallback((managing: boolean) => {
    const consent = readConsent();
    setChoice({ analytics: Boolean(consent?.analytics), marketing: Boolean(consent?.marketing) });
    setManage(managing);
    setError(false);
    setOpen(true);
    setOpened((count) => count + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    if (document.querySelector("main[data-page~='cookie-privacy-page']")) {
      // The page button and the footer "Cookie Preferences" link both open the dialog.
      const onClick = (event: MouseEvent) => {
        const link = (event.target as Element | null)?.closest?.("[data-cookie-settings-link]");
        if (!link) return;
        event.preventDefault();
        show(true);
      };
      document.addEventListener("click", onClick);
      const timer = location.hash === "#cookie-settings" ? window.setTimeout(() => show(true), 0) : 0;
      return () => {
        clearTimeout(timer);
        document.removeEventListener("click", onClick);
      };
    }
    if (readConsent()) return;
    const timer = window.setTimeout(() => show(false), 900);
    return () => clearTimeout(timer);
  }, [enabled, show]);

  // Each opening (or switch between notice and preferences) moves focus and lifts the words in.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!opened || !dialog) return;
    if (manage) dialog.querySelector<HTMLInputElement>("[data-cookie-preferences] input:not(:disabled)")?.focus({ preventScroll: true });
    else if (document.activeElement !== manageRef.current) manageRef.current?.focus({ preventScroll: true });
    if (!split) return;
    const words = Array.from(dialog.querySelectorAll(".cookie-consent__word-content")).filter((word) => !word.closest("[hidden]"));
    if (!words.length) return;
    const tween = gsap.fromTo(words, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.48, stagger: 0.012, ease: "power3.out", overwrite: true });
    return () => {
      tween.kill();
    };
  }, [opened, manage, split]);

  const close = () => {
    if (dialogRef.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    setOpen(false);
  };
  const decide = (next: Choice) => {
    if (!storeConsent(next)) {
      setError(true);
      return;
    }
    close();
  };

  if (!enabled) return null;
  return (
    <section
      className="cookie-consent"
      id="cookie-consent"
      role="dialog"
      aria-modal="false"
      aria-hidden={open ? "false" : "true"}
      aria-labelledby="cookie-consent-title"
      inert={!open}
      ref={dialogRef}
    >
      <div className="cookie-consent__content">
        <h2 className="cookie-consent__title" id="cookie-consent-title">
          <Words text="Cookies" split={split} />
        </h2>
        <p className="cookie-consent__text cookie-consent__notice-text" data-cookie-notice="">
          <Words text="Analytics and marketing stay off unless you opt in. Your choice is saved on this device only. Read our " split={split} />
          <a className="cookie-consent__link" href="privacy" target="_blank" rel="noopener noreferrer">
            <Words text="Privacy policy" split={split} />
          </a>
          <Words text=" or " split={split} />
          <button
            className="cookie-consent__link cookie-consent__button--manage"
            type="button"
            data-cookie-action="manage"
            ref={manageRef}
            onClick={() => {
              setManage(!manage);
              setError(false);
              setOpened((count) => count + 1);
            }}
          >
            <Words text={manage ? "Back" : "Customize"} split={split} />
          </button>
          <Words text="." split={split} />
        </p>
        <div className="cookie-consent__preferences" data-cookie-preferences="" hidden={!manage}>
          <p className="cookie-consent__preferences-intro">
            <Words text="Choose which optional preferences to save. Necessary storage is always on so we can remember your choice." split={split} />
          </p>
          <label className="cookie-consent__toggle-row">
            <span className="cookie-consent__toggle-copy">
              <strong>
                <Words text="Necessary" split={split} />
              </strong>
              <span>
                <Words text="Stores your cookie choices." split={split} />
              </span>
            </span>
            <input className="cookie-consent__toggle" type="checkbox" checked disabled aria-label="Necessary storage, always on" readOnly />
          </label>
          {(
            [
              ["analytics", "Analytics", "Allow optional analytics technologies.", "Allow analytics"],
              ["marketing", "Marketing", "Allow optional marketing technologies.", "Allow marketing"],
            ] as const
          ).map(([key, title, text, label]) => (
            <label className="cookie-consent__toggle-row" key={key}>
              <span className="cookie-consent__toggle-copy">
                <strong>
                  <Words text={title} split={split} />
                </strong>
                <span>
                  <Words text={text} split={split} />
                </span>
              </span>
              <input
                className="cookie-consent__toggle"
                type="checkbox"
                data-cookie-category={key}
                aria-label={label}
                checked={choice[key]}
                onChange={(event) => setChoice({ ...choice, [key]: event.target.checked })}
              />
            </label>
          ))}
        </div>
        <p className="cookie-consent__notice" data-cookie-error="" role="status" hidden={!error}>
          <Words text="Your preferences could not be saved in this browser. Check your storage settings and try again." split={split} />
        </p>
        <div className={`cookie-consent__actions${manage ? " is-managing" : ""}`} data-cookie-actions="">
          <button
            className="cookie-consent__button"
            type="button"
            data-cookie-action="decline"
            aria-label="Reject all optional preferences"
            hidden={manage}
            onClick={() => decide({ analytics: false, marketing: false })}
          >
            <Words text="Decline" split={split} />
          </button>
          <button
            className="cookie-consent__button cookie-consent__button--accept"
            type="button"
            data-cookie-action={manage ? "save" : "accept"}
            onClick={() => decide(manage ? choice : { analytics: true, marketing: true })}
          >
            <Words text={manage ? "Save preferences" : "Accept"} split={split} />
          </button>
        </div>
      </div>
    </section>
  );
}
