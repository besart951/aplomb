import type { UndoEntry } from "@aplomb/core";

export interface Toast {
  readonly id: number;
  readonly message: string;
  /** Set when the toast offers "Undo" for this history entry. */
  readonly undoId: number | null;
}

/**
 * Transient notifications (Modern Web Guidance "toast notifications"):
 * - shown in one consistent region; held back while a modal dialog is open,
 * - frequent, low-importance events, so they time out, but never while the
 *   pointer or focus is inside the region,
 * - announced with `ariaNotify()` (live region only as fallback),
 * - their one action (Undo) is also available via Ctrl/Cmd+Z and the command palette.
 */
export class ToastCenter {
  static readonly LIFETIME_MS = 6_000;
  static readonly MAX = 3;

  toasts = $state<Toast[]>([]);
  readonly announcesNatively = typeof document !== "undefined" && "ariaNotify" in document;
  readonly #timers = new Map<number, ReturnType<typeof setTimeout>>();
  #held: { message: string; undo: UndoEntry | undefined }[] = [];
  #nextId = 1;
  #paused = false;

  constructor() {
    // `close` does not bubble, so listen in the capture phase for any dialog closing.
    document.addEventListener("close", () => queueMicrotask(() => this.#release()), true);
  }

  show(message: string, undo?: UndoEntry): void {
    if (ToastCenter.#modalOpen()) {
      this.#held.push({ message, undo });
      return;
    }
    const toast: Toast = { id: this.#nextId++, message, undoId: undo?.id ?? null };
    this.toasts = [...this.toasts, toast].slice(-ToastCenter.MAX);
    if (!this.#paused) this.#schedule(toast.id);
    if (this.announcesNatively) {
      (document as Document & { ariaNotify: (text: string) => void }).ariaNotify(
        undo ? `${message}. Actions available.` : message,
      );
    }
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

  #release(): void {
    if (ToastCenter.#modalOpen()) return;
    const held = this.#held;
    this.#held = [];
    for (const item of held) this.show(item.message, item.undo);
  }

  static #modalOpen(): boolean {
    return document.querySelector("dialog:modal") !== null;
  }
}
