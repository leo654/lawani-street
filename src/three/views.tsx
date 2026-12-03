"use client";

import Cup from "./Cup";
import FooterField from "./FooterField";
import Slot from "./Slot";

/** The footer field, drawn into the wordmark panel it sits in. */
export function FooterFieldView() {
  return (
    <Slot className="ll-footer__webgl">
      <FooterField />
    </Slot>
  );
}

/** The coffee cup, drawn over its box on the home page. */
export function CupView({ root }: { root: HTMLElement }) {
  return (
    <Slot className="ll-cup__webgl">
      <Cup root={root} />
    </Slot>
  );
}
