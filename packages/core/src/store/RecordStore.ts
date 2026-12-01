import { Emitter } from "../shared/Emitter.ts";
import { HybridTimestamp, type HybridClock } from "../shared/HybridClock.ts";
import type { CollectionMap, CollectionName, StoredRecord } from "./Collections.ts";

export const ChangeOrigin = {
  Local: "local",
  Remote: "remote",
  Load: "load",
} as const;
export type ChangeOrigin = (typeof ChangeOrigin)[keyof typeof ChangeOrigin];

/** A local write about to happen, with the record it replaces (for undo). */
export interface RecordWrite {
  readonly collection: CollectionName;
  readonly id: string;
  readonly previous: StoredRecord | undefined;
}

export interface RecordChange {
  readonly origin: ChangeOrigin;
  readonly records: readonly StoredRecord[];
}

/**
 * In-memory source of truth for all records of one user. Local writes are
 * stamped with the device's hybrid clock; remote records merge last-writer-wins.
 * Persistence, sync and UI observe {@link changes}.
 */
export class RecordStore {
  readonly changes = new Emitter<RecordChange>();
  readonly writes = new Emitter<RecordWrite>();
  readonly #hlc: HybridClock;
  readonly #data = new Map<CollectionName, Map<string, StoredRecord>>();
  #capturing: StoredRecord[] | null = null;

  constructor(hlc: HybridClock) {
    this.#hlc = hlc;
  }

  get<C extends CollectionName>(collection: C, id: string): CollectionMap[C] | undefined {
    const record = this.#bucket(collection).get(id);
    return record && !record.deleted ? (record.data as CollectionMap[C]) : undefined;
  }

  /** True when the record exists, including deleted tombstones. */
  knows(collection: CollectionName, id: string): boolean {
    return this.#bucket(collection).has(id);
  }

  list<C extends CollectionName>(collection: C): CollectionMap[C][] {
    const out: CollectionMap[C][] = [];
    for (const record of this.#bucket(collection).values()) {
      if (!record.deleted && record.data) out.push(record.data as CollectionMap[C]);
    }
    return out;
  }

  put<C extends CollectionName>(collection: C, data: CollectionMap[C] & { id: string }): void {
    this.#writeLocal({
      collection,
      id: data.id,
      hlc: this.#hlc.tick().toString(),
      deleted: false,
      data,
    });
  }

  remove(collection: CollectionName, id: string): void {
    if (!this.#bucket(collection).has(id)) return;
    this.#writeLocal({
      collection,
      id,
      hlc: this.#hlc.tick().toString(),
      deleted: true,
      data: null,
    });
  }

  /** Several local writes as one change notification. */
  batch(work: () => void): void {
    const pending: StoredRecord[] = [];
    const unsubscribe = this.#capture(pending);
    try {
      work();
    } finally {
      unsubscribe();
    }
    if (pending.length > 0) this.changes.emit({ origin: ChangeOrigin.Local, records: pending });
  }

  /** Merges records from another device; returns the ones that won. */
  merge(
    records: readonly StoredRecord[],
    origin: ChangeOrigin = ChangeOrigin.Remote,
  ): StoredRecord[] {
    const accepted: StoredRecord[] = [];
    for (const record of records) {
      this.#hlc.observe(HybridTimestamp.parse(record.hlc));
      const current = this.#bucket(record.collection).get(record.id);
      if (current && current.hlc >= record.hlc) continue;
      this.#bucket(record.collection).set(record.id, record);
      accepted.push(record);
    }
    if (accepted.length > 0) this.changes.emit({ origin, records: accepted });
    return accepted;
  }

  /** Every record including tombstones, for persistence snapshots. */
  allRecords(): StoredRecord[] {
    return [...this.#data.values()].flatMap((bucket) => [...bucket.values()]);
  }

  #capture(into: StoredRecord[]): () => void {
    const previous = this.#capturing;
    this.#capturing = into;
    return () => {
      this.#capturing = previous;
    };
  }

  #writeLocal(record: StoredRecord): void {
    this.writes.emit({
      collection: record.collection,
      id: record.id,
      previous: this.#bucket(record.collection).get(record.id),
    });
    this.#bucket(record.collection).set(record.id, record);
    if (this.#capturing) this.#capturing.push(record);
    else this.changes.emit({ origin: ChangeOrigin.Local, records: [record] });
  }

  #bucket(collection: CollectionName): Map<string, StoredRecord> {
    let bucket = this.#data.get(collection);
    if (!bucket) {
      bucket = new Map();
      this.#data.set(collection, bucket);
    }
    return bucket;
  }
}
