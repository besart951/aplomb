import { ChangeOrigin, Emitter, ExhaustiveCheck, type RecordStore } from "@aplomb/core";
import { ApiErrorKind } from "../api/ApiClient.ts";
import type { RecordPersistence } from "../persistence/RecordPersistence.ts";
import type { StorePersister } from "../persistence/StorePersister.ts";
import type { SyncTransport } from "./SyncTransport.ts";

export const SyncStatus = {
  Idle: "idle",
  Syncing: "syncing",
  Offline: "offline",
  SignedOut: "signedOut",
  Error: "error",
} as const;
export type SyncStatus = (typeof SyncStatus)[keyof typeof SyncStatus];

/** Pluggable timer so the engine stays testable. */
export interface Scheduler {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export class BrowserScheduler implements Scheduler {
  setTimeout(fn: () => void, ms: number): unknown {
    return globalThis.setTimeout(fn, ms);
  }
  clearTimeout(handle: unknown): void {
    globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>);
  }
}

/**
 * Pushes the outbox and pulls remote changes in one exchange (NFR-02).
 * Local changes trigger a debounced sync; callers add triggers such as
 * `online`, focus and an interval.
 */
export class SyncEngine {
  static readonly CURSOR_KEY = "syncCursor";
  static readonly DEBOUNCE_MS = 1_500;

  readonly status = new Emitter<SyncStatus>();
  /** Fires after remote records were merged (e.g. to reconcile running timers). */
  readonly remoteApplied = new Emitter<number>();

  readonly #store: RecordStore;
  readonly #persistence: RecordPersistence;
  readonly #persister: StorePersister;
  readonly #transport: SyncTransport;
  readonly #scheduler: Scheduler;
  #current: SyncStatus = SyncStatus.Idle;
  #pending: unknown = null;
  #running: Promise<void> | null = null;
  #again = false;
  #enabled = false;
  #unsubscribe: (() => void) | null = null;

  constructor(
    store: RecordStore,
    persistence: RecordPersistence,
    persister: StorePersister,
    transport: SyncTransport,
    scheduler: Scheduler,
  ) {
    this.#store = store;
    this.#persistence = persistence;
    this.#persister = persister;
    this.#transport = transport;
    this.#scheduler = scheduler;
  }

  get current(): SyncStatus {
    return this.#current;
  }

  enable(): void {
    if (this.#enabled) return;
    this.#enabled = true;
    this.#unsubscribe = this.#store.changes.subscribe((change) => {
      if (change.origin === ChangeOrigin.Local) this.requestSync();
    });
    this.requestSync(0);
  }

  disable(): void {
    this.#enabled = false;
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    if (this.#pending !== null) this.#scheduler.clearTimeout(this.#pending);
    this.#pending = null;
    this.#set(SyncStatus.SignedOut);
  }

  requestSync(delayMs: number = SyncEngine.DEBOUNCE_MS): void {
    if (!this.#enabled) return;
    if (this.#pending !== null) this.#scheduler.clearTimeout(this.#pending);
    this.#pending = this.#scheduler.setTimeout(() => {
      this.#pending = null;
      void this.syncNow();
    }, delayMs);
  }

  /** Runs one exchange; concurrent calls coalesce into one follow-up run. */
  async syncNow(): Promise<void> {
    if (!this.#enabled) return;
    if (this.#running) {
      this.#again = true;
      return this.#running;
    }
    this.#running = this.#exchange().finally(() => {
      this.#running = null;
      if (this.#again) {
        this.#again = false;
        void this.syncNow();
      }
    });
    return this.#running;
  }

  async #exchange(): Promise<void> {
    this.#set(SyncStatus.Syncing);
    await this.#persister.flushed();
    const outbox = await this.#persistence.loadOutbox();
    const since = await this.#persistence.getMeta(SyncEngine.CURSOR_KEY);
    const result = await this.#transport.exchange({ since, records: outbox });
    if (!result.ok) {
      this.#set(SyncEngine.#statusFor(result.error.kind));
      return;
    }
    await this.#persistence.acknowledge(outbox);
    const applied = this.#store.merge(result.value.records, ChangeOrigin.Remote);
    await this.#persister.flushed();
    await this.#persistence.setMeta(SyncEngine.CURSOR_KEY, result.value.cursor);
    if (applied.length > 0) this.remoteApplied.emit(applied.length);
    if (result.value.more) this.#again = true;
    this.#set(SyncStatus.Idle);
  }

  static #statusFor(kind: ApiErrorKind): SyncStatus {
    switch (kind) {
      case ApiErrorKind.Offline:
        return SyncStatus.Offline;
      case ApiErrorKind.Unauthorized:
        return SyncStatus.SignedOut;
      case ApiErrorKind.Invalid:
      case ApiErrorKind.Conflict:
      case ApiErrorKind.Server:
        return SyncStatus.Error;
      default:
        return ExhaustiveCheck.never(kind);
    }
  }

  #set(status: SyncStatus): void {
    if (this.#current === status) return;
    this.#current = status;
    this.status.emit(status);
  }
}
