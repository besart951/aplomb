import type { StoredRecord } from "@aplomb/core";
import { RecordKey, type RecordPersistence } from "./RecordPersistence.ts";

const RECORDS = "records";
const OUTBOX = "outbox";
const META = "meta";

/** IndexedDB adapter: survives reloads and offline periods (NFR-01). */
export class IndexedDbPersistence implements RecordPersistence {
  static readonly VERSION = 1;

  readonly #name: string;
  #db: Promise<IDBDatabase> | null = null;

  constructor(name: string) {
    this.#name = name;
  }

  static isAvailable(): boolean {
    return typeof indexedDB !== "undefined";
  }

  async loadRecords(): Promise<StoredRecord[]> {
    return this.#all<StoredRecord>(RECORDS);
  }

  async saveRecords(records: readonly StoredRecord[]): Promise<void> {
    await this.#write(RECORDS, (store) => {
      for (const r of records) store.put(r, RecordKey.of(r));
    });
  }

  async loadOutbox(): Promise<StoredRecord[]> {
    return this.#all<StoredRecord>(OUTBOX);
  }

  async addToOutbox(records: readonly StoredRecord[]): Promise<void> {
    await this.#write(OUTBOX, (store) => {
      for (const r of records) store.put(r, RecordKey.of(r));
    });
  }

  async acknowledge(records: readonly StoredRecord[]): Promise<void> {
    const db = await this.#open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(OUTBOX, "readwrite");
      const store = tx.objectStore(OUTBOX);
      for (const r of records) {
        const key = RecordKey.of(r);
        const req = store.get(key);
        req.onsuccess = () => {
          const pending = req.result as StoredRecord | undefined;
          if (pending && pending.hlc <= r.hlc) store.delete(key);
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async getMeta(key: string): Promise<string | null> {
    const db = await this.#open();
    return new Promise((resolve, reject) => {
      const req = db.transaction(META, "readonly").objectStore(META).get(key);
      req.onsuccess = () => resolve(typeof req.result === "string" ? req.result : null);
      req.onerror = () => reject(req.error);
    });
  }

  async setMeta(key: string, value: string | null): Promise<void> {
    await this.#write(META, (store) => {
      if (value === null) store.delete(key);
      else store.put(value, key);
    });
  }

  async clear(): Promise<void> {
    for (const name of [RECORDS, OUTBOX, META]) await this.#write(name, (store) => store.clear());
  }

  #open(): Promise<IDBDatabase> {
    this.#db ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(this.#name, IndexedDbPersistence.VERSION);
      req.onupgradeneeded = () => {
        for (const name of [RECORDS, OUTBOX, META]) {
          if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.#db;
  }

  async #all<T>(name: string): Promise<T[]> {
    const db = await this.#open();
    return new Promise((resolve, reject) => {
      const req = db.transaction(name, "readonly").objectStore(name).getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    });
  }

  async #write(name: string, work: (store: IDBObjectStore) => void): Promise<void> {
    const db = await this.#open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(name, "readwrite");
      work(tx.objectStore(name));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
}
