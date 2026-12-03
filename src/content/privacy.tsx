import { RichText } from "@payloadcms/richtext-lexical/react";
import { getPrivacy } from "@/lib/content";

/** Privacy and cookie notice (edited in the editor's Privacy page). */
export default async function PrivacyContent() {
  const privacy = await getPrivacy();
  return (
    <>
      <h1>{privacy.heading}</h1>
      <p className="cookie-privacy-page__updated">{privacy.updated}</p>
      <RichText data={privacy.body} disableContainer />
      <a className="cookie-privacy-page__settings" id="cookie-settings" href="#cookie-settings" data-cookie-settings-link="">
        Manage cookie preferences
      </a>
    </>
  );
}
