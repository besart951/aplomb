import { AutoScroller } from "./AutoScroller.ts";
import { DropPlaceholder } from "./DropPlaceholder.ts";

/** Where an item was dropped: the target zone and its new neighbours. */
export interface DropTarget {
  readonly itemId: string;
  readonly zoneId: string;
  readonly beforeId: string | null;
  readonly afterId: string | null;
  readonly index: number;
}

export type DropHandler = (target: DropTarget) => void;

interface ActiveDrag {
  readonly pointerId: number;
  readonly item: HTMLElement;
  readonly handle: HTMLElement;
  readonly startX: number;
  readonly startY: number;
  readonly placeholder: DropPlaceholder;
  readonly origin: {
    readonly zone: HTMLElement;
    readonly beforeId: string | null;
    readonly afterId: string | null;
  };
  target: DropTarget | null;
  x: number;
  y: number;
}

/**
 * Pointer and keyboard reordering across one or more lists (zones), following
 * the Modern Web Guidance drag-and-drop pattern (dedicated handle, pointer
 * capture, one followed pointer, layout-based targets, Escape cancels, auto
 * scroll, Alt + arrows for the keyboard). Feedback uses the "reserve space"
 * option: the item lifts out of the list, its slot collapses and a checkered
 * placeholder opens where it will land while the others move aside.
 * Markup contract: `[data-zone=id]` (with `data-zone-order`) › `[data-item=id]` (`data-done`
 * marks finished items, which stay below the open ones) › `[data-handle]`.
 */
export class SortableBoard {
  readonly #onDrop: DropHandler;
  readonly #announce: (label: string, position: number) => void;
  readonly #scroller = new AutoScroller(() => this.#retarget());
  #root: HTMLElement | null = null;
  #drag: ActiveDrag | null = null;
  #hoverZone: HTMLElement | null = null;

  constructor(onDrop: DropHandler, announce: (label: string, position: number) => void) {
    this.#onDrop = onDrop;
    this.#announce = announce;
  }

  /** Svelte action. */
  readonly attach = (root: HTMLElement): { destroy(): void } => {
    this.#root = root;
    root.addEventListener("pointerdown", this.#down);
    root.addEventListener("keydown", this.#key);
    return {
      destroy: () => {
        root.removeEventListener("pointerdown", this.#down);
        root.removeEventListener("keydown", this.#key);
        this.#end();
      },
    };
  };

  readonly #down = (event: PointerEvent): void => {
    if (event.button !== 0 || this.#drag) return;
    const handle = (event.target as Element).closest<HTMLElement>("[data-handle]");
    const item = handle?.closest<HTMLElement>("[data-item]");
    const zone = item?.closest<HTMLElement>("[data-zone]");
    if (!handle || !item || !zone) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);

    const rect = item.getBoundingClientRect();
    const placeholder = new DropPlaceholder(rect.height);
    const siblings = this.#items(zone);
    const index = siblings.indexOf(item);
    zone.insertBefore(placeholder.element, item);
    SortableBoard.#lift(item, rect);
    this.#drag = {
      pointerId: event.pointerId,
      item,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      placeholder,
      origin: {
        zone,
        beforeId: siblings[index - 1]?.dataset["item"] ?? null,
        afterId: siblings[index + 1]?.dataset["item"] ?? null,
      },
      target: null,
      x: event.clientX,
      y: event.clientY,
    };
    document.documentElement.classList.add("is-dragging");
    document.addEventListener("pointermove", this.#move);
    document.addEventListener("pointerup", this.#up);
    document.addEventListener("pointercancel", this.#cancel);
    document.addEventListener("keydown", this.#escape);
    handle.addEventListener("lostpointercapture", this.#cancel);
    this.#scroller.start(SortableBoard.#scrollParent(this.#root));
  };

  readonly #move = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.item.style.translate = `${drag.x - drag.startX}px ${drag.y - drag.startY}px`;
    this.#scroller.track(drag.x, drag.y);
    this.#retarget();
  };

  /** Finds the destination for the current pointer and opens the placeholder there. */
  #retarget(): void {
    const drag = this.#drag;
    if (!drag) return;
    const zone = this.#zoneAt(drag.x, drag.y);
    this.#highlight(zone);
    if (!zone) return;
    const peers = this.#peers(zone, drag.item);
    const found = peers.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return drag.y < r.top + r.height / 2;
    });
    const index = found === -1 ? peers.length : found;
    drag.target = this.#targetAt(zone, drag.item, peers, index);
    drag.placeholder.moveTo(zone, peers[index] ?? this.#boundary(zone, drag.item));
  }

  readonly #up = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const target = drag.target;
    const released = drag.item.getBoundingClientRect();
    const id = drag.item.dataset["item"] ?? "";
    const moves = target !== null && !this.#isNoop(drag, target);
    if (moves) drag.item.dataset["landing"] = "";
    this.#end();
    if (target && moves) this.#commit(drag.item, target);
    this.#land(id, released);
  };

  readonly #cancel = (): void => {
    const drag = this.#drag;
    if (!drag) return;
    const released = drag.item.getBoundingClientRect();
    this.#end();
    this.#land(drag.item.dataset["item"] ?? "", released);
  };

  readonly #escape = (event: KeyboardEvent): void => {
    if (event.key === "Escape") this.#cancel();
  };

  /** Animates the item from where it was released to its final slot (drag-end animation). */
  #land(id: string, released: DOMRect): void {
    requestAnimationFrame(() => {
      const node = this.#root?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"]`);
      if (!node) return;
      delete node.dataset["landing"];
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const final = node.getBoundingClientRect();
      const dx = released.left - final.left;
      const dy = released.top - final.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      node.animate(
        [
          { translate: `${dx}px ${dy}px`, scale: "1.02" },
          { translate: "0 0", scale: "1" },
        ],
        { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    });
  }

  readonly #key = (event: KeyboardEvent): void => {
    if (!event.altKey) return;
    const handle = (event.target as Element).closest<HTMLElement>("[data-handle]");
    const item = handle?.closest<HTMLElement>("[data-item]");
    const zone = item?.closest<HTMLElement>("[data-zone]");
    if (!item || !zone) return;
    const target = this.#keyboardTarget(event.key, item, zone);
    if (!target) return;
    event.preventDefault();
    this.#commit(item, target);
    const itemId = item.dataset["item"];
    requestAnimationFrame(() =>
      this.#root
        ?.querySelector<HTMLElement>(`[data-item="${CSS.escape(itemId ?? "")}"] [data-handle]`)
        ?.focus(),
    );
  };

  #keyboardTarget(key: string, item: HTMLElement, zone: HTMLElement): DropTarget | null {
    const peers = this.#peers(zone, item);
    // Position among its peers = how many of them come before it.
    const index = peers.filter(
      (el) => el.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).length;
    switch (key) {
      case "ArrowUp":
        return index > 0 ? this.#targetAt(zone, item, peers, index - 1) : null;
      case "ArrowDown":
        return index < peers.length ? this.#targetAt(zone, item, peers, index + 1) : null;
      case "ArrowLeft":
      case "ArrowRight": {
        const next = this.#adjacentZone(zone, key === "ArrowLeft" ? -1 : 1);
        if (!next) return null;
        const others = this.#peers(next, item);
        return this.#targetAt(next, item, others, others.length);
      }
      default:
        return null;
    }
  }

  #commit(item: HTMLElement, target: DropTarget): void {
    this.#onDrop(target);
    this.#announce(item.dataset["label"] ?? "", target.index + 1);
  }

  #end(): void {
    const drag = this.#drag;
    this.#scroller.stop();
    if (drag) {
      drag.placeholder.remove();
      SortableBoard.#drop(drag.item);
      drag.handle.removeEventListener("lostpointercapture", this.#cancel);
      if (drag.handle.hasPointerCapture(drag.pointerId))
        drag.handle.releasePointerCapture(drag.pointerId);
    }
    this.#drag = null;
    this.#highlight(null);
    document.documentElement.classList.remove("is-dragging");
    document.removeEventListener("pointermove", this.#move);
    document.removeEventListener("pointerup", this.#up);
    document.removeEventListener("pointercancel", this.#cancel);
    document.removeEventListener("keydown", this.#escape);
  }

  /** Takes the item out of the flow at its current position so its slot can collapse. */
  static #lift(item: HTMLElement, rect: DOMRect): void {
    Object.assign(item.style, {
      position: "fixed",
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      margin: "0",
    });
    item.classList.add("drag-lifted");
  }

  static #drop(item: HTMLElement): void {
    for (const property of ["position", "left", "top", "width", "margin", "translate"] as const) {
      item.style.removeProperty(property);
    }
    item.classList.remove("drag-lifted");
  }

  #highlight(zone: HTMLElement | null): void {
    if (this.#hoverZone === zone) return;
    this.#hoverZone?.removeAttribute("data-drop-target");
    zone?.setAttribute("data-drop-target", "");
    this.#hoverZone = zone;
  }

  #zoneAt(x: number, y: number): HTMLElement | null {
    const zones = [...(this.#root?.querySelectorAll<HTMLElement>("[data-zone]") ?? [])];
    return (
      zones.find((zone) => {
        const r = zone.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top - 24 && y <= r.bottom + 48;
      }) ?? null
    );
  }

  #targetAt(
    zone: HTMLElement,
    item: HTMLElement,
    siblings: HTMLElement[],
    index: number,
  ): DropTarget {
    const others = siblings.filter((el) => el !== item);
    return {
      itemId: item.dataset["item"] ?? "",
      zoneId: zone.dataset["zone"] ?? "",
      beforeId: others[index - 1]?.dataset["item"] ?? null,
      afterId: others[index]?.dataset["item"] ?? null,
      index,
    };
  }

  #isNoop(drag: ActiveDrag, target: DropTarget): boolean {
    return (
      drag.origin.zone.dataset["zone"] === target.zoneId &&
      drag.origin.beforeId === target.beforeId &&
      drag.origin.afterId === target.afterId
    );
  }

  /**
   * Items a task can be placed among: open tasks among open ones, finished ones
   * among finished ones (finished tasks always sit below the open ones).
   */
  #peers(zone: HTMLElement, item: HTMLElement): HTMLElement[] {
    const done = SortableBoard.#isDone(item);
    return this.#items(zone).filter((el) => el !== item && SortableBoard.#isDone(el) === done);
  }

  /** Where the open tasks end: the first finished item, so open ones never land below it. */
  #boundary(zone: HTMLElement, item: HTMLElement): HTMLElement | null {
    if (SortableBoard.#isDone(item)) return null;
    return this.#items(zone).find((el) => el !== item && SortableBoard.#isDone(el)) ?? null;
  }

  static #isDone(item: HTMLElement): boolean {
    return item.dataset["done"] !== undefined;
  }

  #items(zone: HTMLElement): HTMLElement[] {
    return [...zone.querySelectorAll<HTMLElement>(":scope > [data-item]")];
  }

  #adjacentZone(zone: HTMLElement, step: number): HTMLElement | null {
    const zones = [...(this.#root?.querySelectorAll<HTMLElement>("[data-zone]") ?? [])].sort(
      (a, b) => Number(a.dataset["zoneOrder"] ?? 0) - Number(b.dataset["zoneOrder"] ?? 0),
    );
    return zones[zones.indexOf(zone) + step] ?? null;
  }

  static #scrollParent(element: HTMLElement | null): HTMLElement | null {
    for (let el = element; el; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth && /(auto|scroll)/.test(getComputedStyle(el).overflowX))
        return el;
    }
    return null;
  }
}
