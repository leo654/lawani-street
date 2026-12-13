// Lawani St marks for the content editor (Payload admin): the logo on the sign-in screens and the
// small icon at the top of the editor. Both use the site's own "L:" mark, served from public/.
const MARK = "/assets/site/shared/images/logo.svg";

/** Sign-in and first-user screens. */
export function Logo() {
  return (
    <span className="ll-admin-logo">
      <img className="ll-admin-logo__mark" src={MARK} alt="" width={60} height={60} />
      <span className="ll-admin-logo__words">
        <span className="ll-admin-logo__role">CONTENT EDITOR</span>
      </span>
    </span>
  );
}

/** Top bar of the editor, beside the breadcrumbs. */
export function Icon() {
  return <img className="ll-admin-icon" src={MARK} alt="Lawani St" width={20} height={20} />;
}
