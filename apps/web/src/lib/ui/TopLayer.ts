/**
 * Animated close for dialogs (Modern Web Guidance "animate to/from top layer").
 * Browsers that transition `display` and `overlay` animate the exit in CSS;
 * elsewhere `data-closing` runs the exit transition before `close()`.
 */
export class TopLayer {
  static #displayTransitions: boolean | undefined;

  static async close(dialog: HTMLDialogElement): Promise<void> {
    if (!TopLayer.#supportsExit()) {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => setTimeout(resolve, 2_000)),
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    dialog.close();
  }

  /** Routes Esc and light dismiss through the animated close. Svelte action. */
  static attach(dialog: HTMLDialogElement): { destroy(): void } {
    const oncancel = (event: Event) => {
      if (TopLayer.#supportsExit()) return;
      event.preventDefault();
      void TopLayer.close(dialog);
    };
    dialog.addEventListener("cancel", oncancel);
    return { destroy: () => dialog.removeEventListener("cancel", oncancel) };
  }

  static #supportsExit(): boolean {
    return CSS.supports("overlay", "auto") && TopLayer.#canTransitionDisplay();
  }

  static #canTransitionDisplay(): boolean {
    if (TopLayer.#displayTransitions !== undefined) return TopLayer.#displayTransitions;
    if (!CSS.supports("transition-behavior", "allow-discrete"))
      return (TopLayer.#displayTransitions = false);
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    void getComputedStyle(probe).display; // forces a style flush before the change
    probe.style.display = "none";
    TopLayer.#displayTransitions = getComputedStyle(probe).display === "block";
    probe.remove();
    return TopLayer.#displayTransitions;
  }
}
