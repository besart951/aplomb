import { tick } from "svelte";

export const Direction = { Forward: "forward", Backward: "backward" } as const;
export type Direction = (typeof Direction)[keyof typeof Direction];

/**
 * Directional view transitions for paging through weeks (Modern Web Guidance:
 * directional navigation transitions). The element named `week` slides and
 * fades; the rest of the page stays put. Without the API it simply updates.
 */
export class ViewMotion {
  static step(direction: Direction, update: () => void): void {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduced) {
      update();
      return;
    }
    document.startViewTransition({
      update: async () => {
        update();
        await tick();
      },
      types: [direction],
    });
  }

  /** Paging by a signed amount: negative goes back in time. */
  static shift(by: number, update: () => void): void {
    ViewMotion.step(by < 0 ? Direction.Backward : Direction.Forward, update);
  }
}
