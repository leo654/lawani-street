import { Fragment } from "react";

/** Text with its line breaks kept as <br> (an empty line gives a blank line). */
export default function Breaks({ text }: { text: string }) {
  return text.split("\n").map((line, index) => (
    <Fragment key={index}>
      {index > 0 && <br />}
      {line}
    </Fragment>
  ));
}
