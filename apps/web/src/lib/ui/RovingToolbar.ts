/**
 * Fallback for `focusgroup="toolbar wrap"` (single tab stop, arrow keys, Home/End)
 * where the browser does not support focusgroup yet.
 */
export class RovingToolbar {
  static supported(): boolean {
    return "focusgroup" in HTMLElement.prototype;
  }

  /** Svelte action. */
  static attach(toolbar: HTMLElement): { destroy(): void } {
    if (RovingToolbar.supported()) return { destroy: () => {} };
    const buttons = () => [...toolbar.querySelectorAll<HTMLButtonElement>("button")];
    const setActive = (active: HTMLButtonElement) => {
      for (const b of buttons()) b.tabIndex = b === active ? 0 : -1;
    };
    const first = buttons()[0];
    if (first) setActive(first);
    const onkeydown = (event: KeyboardEvent) => {
      const list = buttons();
      const index = list.indexOf(document.activeElement as HTMLButtonElement);
      if (index === -1) return;
      const next = RovingToolbar.#target(event.key, index, list.length);
      if (next === null) return;
      event.preventDefault();
      const button = list[next];
      if (button) {
        setActive(button);
        button.focus();
      }
    };
    const onfocusin = (event: FocusEvent) => {
      if (event.target instanceof HTMLButtonElement) setActive(event.target);
    };
    toolbar.addEventListener("keydown", onkeydown);
    toolbar.addEventListener("focusin", onfocusin);
    return {
      destroy: () => {
        toolbar.removeEventListener("keydown", onkeydown);
        toolbar.removeEventListener("focusin", onfocusin);
      },
    };
  }

  static #target(key: string, index: number, length: number): number | null {
    switch (key) {
      case "ArrowRight":
        return (index + 1) % length;
      case "ArrowLeft":
        return (index - 1 + length) % length;
      case "Home":
        return 0;
      case "End":
        return length - 1;
      default:
        return null;
    }
  }
}
