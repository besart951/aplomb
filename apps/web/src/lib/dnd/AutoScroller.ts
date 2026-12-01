/**
 * Scrolls the nearest scroll container (and the page) while a drag is near or
 * beyond its edge, faster the deeper the pointer is in the edge zone.
 */
export class AutoScroller {
  static readonly MAX_SPEED = 900; // px per second

  #frame = 0;
  #last = 0;
  #x = 0;
  #y = 0;
  #container: HTMLElement | null = null;
  readonly #onScroll: () => void;

  constructor(onScroll: () => void) {
    this.#onScroll = onScroll;
  }

  start(container: HTMLElement | null): void {
    this.#container = container;
    this.#last = performance.now();
    this.#frame = requestAnimationFrame(this.#tick);
  }

  track(x: number, y: number): void {
    this.#x = x;
    this.#y = y;
  }

  stop(): void {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  readonly #tick = (now: number): void => {
    const dt = Math.min(0.05, (now - this.#last) / 1000);
    this.#last = now;
    let moved = false;
    const box = this.#container?.getBoundingClientRect();
    if (this.#container && box) {
      const dx = AutoScroller.#speed(this.#x, box.left, box.right, box.width);
      if (dx !== 0) {
        this.#container.scrollLeft += dx * dt;
        moved = true;
      }
    }
    const dy = AutoScroller.#speed(this.#y, 0, innerHeight, innerHeight);
    if (dy !== 0) {
      scrollBy(0, dy * dt);
      moved = true;
    }
    if (moved) this.#onScroll();
    this.#frame = requestAnimationFrame(this.#tick);
  };

  static #speed(position: number, start: number, end: number, size: number): number {
    const zone = Math.min(96, size / 3);
    if (position < start + zone)
      return -AutoScroller.MAX_SPEED * Math.min(1, (start + zone - position) / zone);
    if (position > end - zone)
      return AutoScroller.MAX_SPEED * Math.min(1, (position - (end - zone)) / zone);
    return 0;
  }
}
