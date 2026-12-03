/**
 * DOM helpers for motion code that decorates React-rendered markup. React keeps references to the
 * nodes it rendered, so every change here can be undone exactly: original nodes are put back (not
 * re-created) and added nodes removed when the owning scope is disposed.
 */
import type { Scope } from "./scope";

export function all<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

/** Which page this is, from <main data-page="…">. */
export function pageIs(name: string): boolean {
  return Boolean(document.querySelector(`main[data-page~="${name}"]`));
}

/** Sets an attribute until the scope is disposed. */
export function setAttr(scope: Scope, element: Element, name: string, value: string): void {
  const previous = element.getAttribute(name);
  element.setAttribute(name, value);
  scope.add(() => (previous === null ? element.removeAttribute(name) : element.setAttribute(name, previous)));
}

/** Adds classes until the scope is disposed (only the ones that were not there already). */
export function addClass(scope: Scope, element: Element, ...names: string[]): void {
  const added = names.filter((name) => !element.classList.contains(name));
  element.classList.add(...added);
  scope.add(() => element.classList.remove(...added));
}

/** Inserts a node the motion code owns; removed with the scope. */
export function insert(scope: Scope, parent: Node, node: Node, before: Node | null = null): void {
  parent.insertBefore(node, before);
  scope.add(() => node.parentNode?.removeChild(node));
}

/** Replaces one node with others; the original node is put back with the scope. */
export function replaceNode(scope: Scope, original: ChildNode, replacements: Node[]): void {
  const parent = original.parentNode;
  if (!parent) return;
  const marker = replacements[0] ?? null;
  const fragment = document.createDocumentFragment();
  replacements.forEach((node) => fragment.appendChild(node));
  parent.replaceChild(fragment, original);
  scope.add(() => {
    if (marker?.parentNode === parent) parent.insertBefore(original, marker);
    else if (!original.parentNode) parent.appendChild(original);
    replacements.forEach((node) => node.parentNode?.removeChild(node));
  });
}

/** Replaces all of an element's children; the originals come back with the scope. */
export function replaceChildren(scope: Scope, element: Element, replacements: Node[]): void {
  const originals = Array.from(element.childNodes);
  element.replaceChildren(...replacements);
  scope.add(() => element.replaceChildren(...originals));
}
