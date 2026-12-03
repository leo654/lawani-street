/**
 * Collects everything a component sets up outside React (listeners, observers, timers, frames)
 * so it can all be torn down in one call when the component unmounts or the page changes.
 */
export class Scope {
  private disposers: Array<() => void> = [];
  private disposed = false;

  /** Runs `dispose` when the scope is torn down. */
  add(dispose: () => void): void {
    if (this.disposed) dispose();
    else this.disposers.push(dispose);
  }

  on<K extends keyof WindowEventMap>(target: Window, type: K, listener: (event: WindowEventMap[K]) => void, options?: boolean | AddEventListenerOptions): void;
  on<K extends keyof DocumentEventMap>(target: Document, type: K, listener: (event: DocumentEventMap[K]) => void, options?: boolean | AddEventListenerOptions): void;
  on<K extends keyof HTMLElementEventMap>(target: HTMLElement, type: K, listener: (event: HTMLElementEventMap[K]) => void, options?: boolean | AddEventListenerOptions): void;
  on(target: EventTarget, type: string, listener: (event: Event) => void, options?: boolean | AddEventListenerOptions): void;
  on(target: EventTarget, type: string, listener: (event: never) => void, options?: boolean | AddEventListenerOptions): void {
    const handler = listener as EventListener;
    target.addEventListener(type, handler, options);
    this.add(() => target.removeEventListener(type, handler, options));
  }

  /** A media query listener, called on change. */
  media(query: MediaQueryList, listener: (event: MediaQueryListEvent) => void): void {
    query.addEventListener("change", listener);
    this.add(() => query.removeEventListener("change", listener));
  }

  timeout(callback: () => void, delay: number): number {
    const id = window.setTimeout(callback, delay);
    this.add(() => window.clearTimeout(id));
    return id;
  }

  interval(callback: () => void, delay: number): number {
    const id = window.setInterval(callback, delay);
    this.add(() => window.clearInterval(id));
    return id;
  }

  /** One animation frame; cancelled with the scope. */
  frame(callback: FrameRequestCallback): number {
    const id = window.requestAnimationFrame(callback);
    this.add(() => window.cancelAnimationFrame(id));
    return id;
  }

  /** An observer (Intersection, Resize, Mutation…) disconnected with the scope. */
  observer<T extends { disconnect(): void }>(observer: T): T {
    this.add(() => observer.disconnect());
    return observer;
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  dispose(): void {
    this.disposed = true;
    while (this.disposers.length) {
      try {
        this.disposers.pop()!();
      } catch {
        // keep tearing down the rest
      }
    }
  }
}
