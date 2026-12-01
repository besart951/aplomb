import type { StoredRecord } from "@aplomb/core";

/** Port for durable local storage of records, the sync outbox and small metadata. */
export interface RecordPersistence {
  loadRecords(): Promise<StoredRecord[]>;
  saveRecords(records: readonly StoredRecord[]): Promise<void>;
  loadOutbox(): Promise<StoredRecord[]>;
  addToOutbox(records: readonly StoredRecord[]): Promise<void>;
  /** Removes outbox entries whose hlc is not newer than the acknowledged one. */
  acknowledge(records: readonly StoredRecord[]): Promise<void>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string | null): Promise<void>;
  clear(): Promise<void>;
}

export class RecordKey {
  static of(record: Pick<StoredRecord, "collection" | "id">): string {
    return `${record.collection}/${record.id}`;
  }
}
