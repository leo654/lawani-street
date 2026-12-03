/**
 * Where an in-app page change stands. The curtain sets `leaving` once it covers the screen: the
 * page's motion is then taken down (unseen) before the router swaps the page, and starts again for
 * the next one as soon as it is in place.
 */
type Listener = () => void;

const listeners = new Set<Listener>();
let leavingFrom: string | null = null;

export const pageChange = {
  /** The path being left while the curtain is closed, or null. */
  get leavingFrom() {
    return leavingFrom;
  },
  leave(path: string) {
    leavingFrom = path;
    listeners.forEach((listener) => listener());
  },
  arrived() {
    if (leavingFrom === null) return;
    leavingFrom = null;
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
