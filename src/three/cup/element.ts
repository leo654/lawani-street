/**
 * Ties a cup scene to its box on the page (`root`, a `[data-cup-3d]` element): its colours and sleeve
 * lettering come from the box, its framing follows the box's size, and the box takes the drag.
 */
import type { Scope } from "@/motion/scope";
import { bindCupMotion, type CupModel } from "./model";

/** The colours the cup is drawn in: the box's text colour (ink) and `--cup-paper` (see cup-3d.css). */
function readColours(root: HTMLElement) {
  const probe = document.createElement("i");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
  probe.style.color = "var(--cup-paper, #efeee8)";
  root.appendChild(probe);
  const paper = getComputedStyle(probe).color;
  probe.remove();
  return { ink: getComputedStyle(root).color, paper };
}

/** Only a real theme change needs the colours read again (the root's classes change all the time). */
function themeSignature() {
  const html = document.documentElement;
  return `${html.getAttribute("data-theme") ?? ""}|${(html.className.match(/(?:^|\s)(?:dark|light|(?:ll-)?theme-\S+)(?=\s|$)/g) ?? []).join(",")}`;
}

/**
 * Sets the cup up for `root` and keeps it in step with it until `scope` is disposed. `pixelRatio`
 * reports the device pixels per CSS pixel the cup is drawn at. Returns the spin's per-frame step.
 */
export function attachCup(root: HTMLElement, cup: CupModel, scope: Scope, pixelRatio: () => number) {
  const paint = () => {
    const { ink, paper } = readColours(root);
    cup.setColours(ink, paper);
  };
  const family = () => getComputedStyle(root).getPropertyValue("--cup-font").trim() || '"Gridlite", monospace';
  const sleeve = () => cup.setSleeve(root.getAttribute("data-cup-sleeve") ?? "", family());
  paint();
  sleeve();
  document.fonts?.load('700 40px "Gridlite"').then(
    () => !scope.isDisposed && sleeve(),
    () => undefined,
  );

  const fit = () => cup.layout(root.clientWidth, root.clientHeight, pixelRatio());
  fit();
  scope.observer(new ResizeObserver(fit)).observe(root);

  let theme = themeSignature();
  scope
    .observer(
      new MutationObserver(() => {
        const now = themeSignature();
        if (now === theme) return;
        theme = now;
        paint();
      }),
    )
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });

  return bindCupMotion(root, cup, scope);
}
