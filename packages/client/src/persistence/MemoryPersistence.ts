import type { StoredRecord } from "@aplomb/core";
import { RecordKey, type RecordPersistence } from "./RecordPersistence.ts";

/** In-memory adapter for tests and environments without IndexedDB. */
export class MemoryPersistence implements RecordPersistence {
  readonly #records = new Map<string, StoredRecord>();
  readonly #outbox = new Map<string, StoredRecord>();
  readonly #meta = new Map<string, string>();

  async loadRecords(): Promise<StoredRecord[]> {
    return [...this.#records.values()];
  }

  async saveRecords(records: readonly StoredRecord[]): Promise<void> {
    for (const r of records) this.#records.set(RecordKey.of(r), r);
  }

  async loadOutbox(): Promise<StoredRecord[]> {
    return [...this.#outbox.values()];
  }

  async addToOutbox(records: readonly StoredRecord[]): Promise<void> {
    for (const r of records) this.#outbox.set(RecordKey.of(r), r);
  }

  async acknowledge(records: readonly StoredRecord[]): Promise<void> {
    for (const r of records) {
      const key = RecordKey.of(r);
      const pending = this.#outbox.get(key);
      if (pending && pending.hlc <= r.hlc) this.#outbox.delete(key);
    }
  }

  async getMeta(key: string): Promise<string | null> {
    return this.#meta.get(key) ?? null;
  }

  async setMeta(key: string, value: string | null): Promise<void> {
    if (value === null) this.#meta.delete(key);
    else this.#meta.set(key, value);
  }

  async clear(): Promise<void> {
    this.#records.clear();
    this.#outbox.clear();
    this.#meta.clear();
  }
}
