import { ArrowGlyph } from "./Glyph";

type Props = {
  /** The portrait beside the status light. */
  portrait: string;
  /** On the contact page itself the link marks itself as the current page. */
  current?: boolean;
};

/**
 * The header's Inquiries link (after pechschwarz.com's "Anfragen" pill), in this site's square
 * language: a green status light that says "available", the portrait, and the word, which nudges
 * over to let an arrow in on hover. Goes to the contact page from every page.
 */
export default function InquiriesLink({ portrait, current = false }: Props) {
  return (
    <a
      className="ll-inquiries"
      href="contact"
      title="Inquiries: available for new projects"
      aria-label="Inquiries. Available for new projects."
      aria-current={current ? "page" : undefined}
      data-ll-inquiries=""
    >
      <span className="ll-inquiries__status" aria-hidden="true">
        <i className="ll-inquiries__ping" />
        <i className="ll-inquiries__dot" />
      </span>
      <span className="ll-inquiries__portrait" aria-hidden="true">
        <img src={portrait} alt="" width="500" height="594" />
      </span>
      <span className="ll-inquiries__label" aria-hidden="true">
        <span className="ll-inquiries__word">Inquiries</span>
        <span className="ll-inquiries__arrow">
          <ArrowGlyph className="ll-inquiries__arrow-glyph" direction="right" />
        </span>
      </span>
    </a>
  );
}
