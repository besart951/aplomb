import { ChangeOrigin, Emitter, type RecordChange, type RecordStore } from "@aplomb/core";
import type { RecordPersistence } from "./RecordPersistence.ts";

/**
 * Observer that writes every change of the in-memory store to durable storage
 * and queues local changes in the sync outbox. Writes are serialized so a
 * crash never loses an acknowledged change out of order.
 */
export class StorePersister {
  readonly errors = new Emitter<unknown>();
  readonly #store: RecordStore;
  readonly #persistence: RecordPersistence;
  #queue: Promise<void> = Promise.resolve();
  #unsubscribe: (() => void) | null = null;

  constructor(store: RecordStore, persistence: RecordPersistence) {
    this.#store = store;
    this.#persistence = persistence;
  }

  /** Loads persisted records into the store, then starts observing. */
  async start(): Promise<void> {
    const records = await this.#persistence.loadRecords();
    this.#store.merge(records, ChangeOrigin.Load);
    this.#unsubscribe = this.#store.changes.subscribe((change) => this.#enqueue(change));
  }

  stop(): void {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
  }

  /** Resolves when everything observed so far is on disk. */
  flushed(): Promise<void> {
    return this.#queue;
  }

  #enqueue(change: RecordChange): void {
    if (change.origin === ChangeOrigin.Load) return;
    this.#queue = this.#queue
      .then(async () => {
        await this.#persistence.saveRecords(change.records);
        if (change.origin === ChangeOrigin.Local)
          await this.#persistence.addToOutbox(change.records);
      })
      .catch((error: unknown) => this.errors.emit(error));
  }
}
