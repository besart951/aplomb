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
  target: DropTarget | null;
}

/**
 * Pointer and keyboard reordering across one or more lists (zones), following
 * the Modern Web Guidance drag-and-drop pattern: dedicated handles, pointer
 * capture, a drop marker instead of live shifting, Escape to cancel and
 * Alt + arrow keys as keyboard alternative. Markup contract:
 * `[data-zone=id]` (with `data-zone-order`) › `[data-item=id]` › `[data-handle]`.
 */
export class SortableBoard {
  readonly #onDrop: DropHandler;
  readonly #announce: (label: string, position: number) => void;
  #root: HTMLElement | null = null;
  #drag: ActiveDrag | null = null;
  #markerZone: HTMLElement | null = null;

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
    if (!handle || !item) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    this.#drag = {
      pointerId: event.pointerId,
      item,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      target: null,
    };
    item.classList.add("drag-lifted");
    document.documentElement.classList.add("is-dragging");
    document.addEventListener("pointermove", this.#move);
    document.addEventListener("pointerup", this.#up);
    document.addEventListener("pointercancel", this.#cancel);
    document.addEventListener("keydown", this.#escape);
    handle.addEventListener("lostpointercapture", this.#cancel);
  };

  readonly #move = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.item.style.translate = `${event.clientX - drag.startX}px ${event.clientY - drag.startY}px`;
    const zone = this.#zoneAt(event.clientX, event.clientY);
    drag.target = zone ? this.#targetIn(zone, drag.item, event.clientY) : null;
    this.#showMarker(zone, drag.target);
  };

  readonly #up = (event: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const target = drag.target;
    const released = drag.item.getBoundingClientRect();
    const id = drag.item.dataset["item"] ?? "";
    const moves = target !== null && !this.#isNoop(drag.item, target);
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

  readonly #escape = (event: KeyboardEvent): void => {
    if (event.key === "Escape") this.#cancel();
  };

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
    const siblings = this.#items(zone).filter((el) => el !== item);
    const index = this.#items(zone).indexOf(item);
    switch (key) {
      case "ArrowUp":
        return index > 0 ? this.#targetAt(zone, item, siblings, index - 1) : null;
      case "ArrowDown":
        return index < siblings.length ? this.#targetAt(zone, item, siblings, index + 1) : null;
      case "ArrowLeft":
      case "ArrowRight": {
        const next = this.#adjacentZone(zone, key === "ArrowLeft" ? -1 : 1);
        return next
          ? this.#targetAt(next, item, this.#items(next), this.#items(next).length)
          : null;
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
    if (drag) {
      drag.item.classList.remove("drag-lifted");
      drag.item.style.translate = "";
      drag.handle.removeEventListener("lostpointercapture", this.#cancel);
      if (drag.handle.hasPointerCapture(drag.pointerId))
        drag.handle.releasePointerCapture(drag.pointerId);
    }
    this.#drag = null;
    this.#showMarker(null, null);
    document.documentElement.classList.remove("is-dragging");
    document.removeEventListener("pointermove", this.#move);
    document.removeEventListener("pointerup", this.#up);
    document.removeEventListener("pointercancel", this.#cancel);
    document.removeEventListener("keydown", this.#escape);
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

  /** Destination from layout midpoints, not from event.target (pointer capture redirects it). */
  #targetIn(zone: HTMLElement, item: HTMLElement, clientY: number): DropTarget {
    const siblings = this.#items(zone).filter((el) => el !== item);
    const index = siblings.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return clientY < r.top + r.height / 2;
    });
    return this.#targetAt(zone, item, siblings, index === -1 ? siblings.length : index);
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

  #isNoop(item: HTMLElement, target: DropTarget): boolean {
    const zone = item.closest<HTMLElement>("[data-zone]");
    if (zone?.dataset["zone"] !== target.zoneId) return false;
    const list = this.#items(zone);
    const index = list.indexOf(item);
    return (
      list[index - 1]?.dataset["item"] === (target.beforeId ?? undefined) &&
      list[index + 1]?.dataset["item"] === (target.afterId ?? undefined)
    );
  }

  #showMarker(zone: HTMLElement | null, target: DropTarget | null): void {
    if (this.#markerZone && this.#markerZone !== zone) {
      this.#markerZone.removeAttribute("data-drop");
      this.#markerZone.removeAttribute("data-drop-target");
    }
    this.#markerZone = zone;
    if (zone && this.#drag) zone.setAttribute("data-drop-target", "");
    if (!zone || !target || (this.#drag && this.#isNoop(this.#drag.item, target))) {
      zone?.removeAttribute("data-drop");
      return;
    }
    const zoneRect = zone.getBoundingClientRect();
    zone.setAttribute("data-drop", "");
    zone.style.setProperty("--drop-x", `${zoneRect.left}px`);
    zone.style.setProperty("--drop-y", `${this.#markerY(zone, target)}px`);
    zone.style.setProperty("--drop-w", `${zoneRect.width}px`);
  }

  /** Centre of the gap between the new neighbours. */
  #markerY(zone: HTMLElement, target: DropTarget): number {
    const before = target.beforeId
      ? this.#find(zone, target.beforeId)?.getBoundingClientRect()
      : undefined;
    const after = target.afterId
      ? this.#find(zone, target.afterId)?.getBoundingClientRect()
      : undefined;
    if (before && after) return (before.bottom + after.top) / 2;
    if (after) return after.top - 3;
    if (before) return before.bottom + 3;
    return zone.getBoundingClientRect().top + 8;
  }

  #items(zone: HTMLElement): HTMLElement[] {
    return [...zone.querySelectorAll<HTMLElement>(":scope [data-item]")].filter(
      (el) => el.closest("[data-zone]") === zone,
    );
  }

  #find(zone: HTMLElement, id: string): HTMLElement | null {
    return zone.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"]`);
  }

  #adjacentZone(zone: HTMLElement, step: number): HTMLElement | null {
    const zones = [...(this.#root?.querySelectorAll<HTMLElement>("[data-zone]") ?? [])].sort(
      (a, b) => Number(a.dataset["zoneOrder"] ?? 0) - Number(b.dataset["zoneOrder"] ?? 0),
    );
    return zones[zones.indexOf(zone) + step] ?? null;
  }
}
