/**
 * Modern Web Guidance "navbar": one navigation list that is inline when the whole
 * header row fits and a popover behind a "Menu" button when it does not. No
 * fixed breakpoint – the row is measured, so translations and font size count.
 */
export class ResponsiveNav {
  readonly #header: HTMLElement;
  readonly #inner: HTMLElement;
  readonly #list: HTMLElement;
  #wide = false;
  #collapsedAt = 0;

  private constructor(header: HTMLElement, inner: HTMLElement, list: HTMLElement) {
    this.#header = header;
    this.#inner = inner;
    this.#list = list;
  }

  /** Svelte action on the header. */
  static attach(header: HTMLElement): { destroy(): void } {
    const inner = header.querySelector<HTMLElement>("[data-nav-row]");
    const list = header.querySelector<HTMLElement>("[data-nav-list]");
    if (!inner || !list) return { destroy: () => {} };
    const nav = new ResponsiveNav(header, inner, list);
    const observer = new ResizeObserver(() => nav.#measure());
    observer.observe(header);
    observer.observe(list);
    nav.#measure();
    return { destroy: () => observer.disconnect() };
  }

  /** Closes the collapsed menu after a link was chosen. */
  static closeMenu(list: HTMLElement | null | undefined): void {
    if (list?.hasAttribute("popover") && list.matches(":popover-open")) list.hidePopover();
  }

  #measure(): void {
    const width = this.#header.clientWidth;
    // While collapsed, only re-measure when the header got wider (avoids layout thrash).
    if (!this.#wide && this.#collapsedAt !== 0 && width <= this.#collapsedAt) return;
    const wasOpen = this.#list.hasAttribute("popover") && this.#list.matches(":popover-open");
    this.#header.classList.add("is-measuring", "is-wide");
    this.#list.removeAttribute("popover");
    const fits = this.#inner.scrollWidth <= this.#inner.clientWidth;
    if (!fits) {
      this.#header.classList.remove("is-wide");
      this.#list.setAttribute("popover", "auto");
      if (wasOpen) this.#list.showPopover();
      this.#collapsedAt = width;
    }
    this.#wide = fits;
    requestAnimationFrame(() => this.#header.classList.remove("is-measuring"));
  }
}
