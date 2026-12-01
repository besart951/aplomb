/**
 * Reserves the space where a dragged item will land (hatched slot). Moving it
 * animates the siblings out of the way (FLIP), so you see the list make room.
 */
export class DropPlaceholder {
  static readonly DURATION_MS = 180;

  readonly element: HTMLElement;
  readonly #reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(height: number) {
    this.element = document.createElement("li");
    this.element.dataset["placeholder"] = "";
    this.element.setAttribute("aria-hidden", "true");
    this.element.style.blockSize = `${height}px`;
  }

  /** Puts the slot before `next` (or at the end of `zone`), animating everyone affected. */
  moveTo(zone: HTMLElement, next: HTMLElement | null): void {
    if (this.element.parentElement === zone && this.element.nextElementSibling === next) return;
    const affected = this.#affected(zone);
    const before = new Map(affected.map((el) => [el, el.getBoundingClientRect()]));
    if (next) zone.insertBefore(this.element, next);
    else zone.append(this.element);
    if (this.#reduced) return;
    for (const [el, rect] of before) {
      const now = el.getBoundingClientRect();
      const dx = rect.left - now.left;
      const dy = rect.top - now.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], {
        duration: DropPlaceholder.DURATION_MS,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        composite: "add",
      });
    }
  }

  remove(): void {
    this.element.remove();
  }

  /** Items of the zone it enters and of the zone it leaves. */
  #affected(zone: HTMLElement): HTMLElement[] {
    const zones = new Set<HTMLElement>([zone]);
    if (this.element.parentElement) zones.add(this.element.parentElement);
    return [...zones].flatMap((z) => [...z.querySelectorAll<HTMLElement>(":scope > [data-item]")]);
  }
}
