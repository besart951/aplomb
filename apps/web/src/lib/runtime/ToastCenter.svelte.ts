import type { UndoEntry } from "@aplomb/core";

export interface Toast {
  readonly id: number;
  readonly message: string;
  /** Set when the toast offers "Undo" for this history entry. */
  readonly undoId: number | null;
}

/**
 * Transient notifications. Toasts dismiss themselves after a while unless the
 * pointer or keyboard focus is inside the region (timers pause).
 */
export class ToastCenter {
  static readonly LIFETIME_MS = 6_000;
  static readonly MAX = 3;

  toasts = $state<Toast[]>([]);
  readonly #timers = new Map<number, ReturnType<typeof setTimeout>>();
  #nextId = 1;
  #paused = false;

  show(message: string, undo?: UndoEntry): void {
    const toast: Toast = { id: this.#nextId++, message, undoId: undo?.id ?? null };
    this.toasts = [...this.toasts, toast].slice(-ToastCenter.MAX);
    if (!this.#paused) this.#schedule(toast.id);
    ToastCenter.#announce(undo ? `${message}. Undo available.` : message);
  }

  dismiss(id: number): void {
    clearTimeout(this.#timers.get(id));
    this.#timers.delete(id);
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }

  /** Removes toasts that offer to undo an entry that was just undone another way (e.g. Ctrl+Z). */
  dismissUndo(entryId: number): void {
    for (const toast of this.toasts.filter((t) => t.undoId === entryId)) this.dismiss(toast.id);
  }

  pause(): void {
    this.#paused = true;
    for (const timer of this.#timers.values()) clearTimeout(timer);
    this.#timers.clear();
  }

  resume(): void {
    this.#paused = false;
    for (const toast of this.toasts) this.#schedule(toast.id);
  }

  #schedule(id: number): void {
    clearTimeout(this.#timers.get(id));
    this.#timers.set(
      id,
      setTimeout(() => this.dismiss(id), ToastCenter.LIFETIME_MS),
    );
  }

  /** ariaNotify where available; the region is also a polite live region as fallback. */
  static #announce(message: string): void {
    const doc = document as Document & { ariaNotify?: (text: string) => void };
    doc.ariaNotify?.(message);
  }
}
