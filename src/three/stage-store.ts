/**
 * Which 3D slots are on screen. The shared canvas renders only while one is (it is fixed to the
 * viewport, so a visible slot has to be redrawn on every scroll frame); when the last one leaves it
 * draws one empty frame and sleeps.
 */
type Listener = () => void;

const visible = new Set<Element>();
const listeners = new Set<Listener>();
let observer: IntersectionObserver | null = null;
let mounted = 0;

function emit() {
  listeners.forEach((listener) => listener());
}

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
      emit();
    },
    { rootMargin: "80px 0px" },
  );
  return observer;
}

/** Registers a slot element; returns its unregister function. */
export function registerSlot(element: Element): () => void {
  mounted += 1;
  getObserver().observe(element);
  emit();
  return () => {
    mounted -= 1;
    observer?.unobserve(element);
    visible.delete(element);
    emit();
  };
}

export const stage = {
  get anyVisible() {
    return visible.size > 0;
  },
  get slotCount() {
    return mounted;
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
