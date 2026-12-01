import { Collections, type CollectionName, type StoredRecord } from "./Collections.ts";

/** Body of `POST /api/sync`: local changes plus the last server cursor this device has seen. */
export interface SyncRequest {
  readonly since: string | null;
  readonly records: readonly StoredRecord[];
}

/** Records changed on the server after `since` (own echoes included) and the new cursor. */
export interface SyncResponse {
  readonly cursor: string;
  readonly records: readonly StoredRecord[];
  /** More changes are waiting after `cursor`; the client exchanges again. */
  readonly more?: boolean;
}

/** Validates untrusted sync payloads at the boundary. */
export class SyncPayload {
  static readonly MAX_RECORDS = 5_000;
  static readonly MAX_ID_LENGTH = 200;

  static parseRequest(input: unknown): SyncRequest | null {
    if (!SyncPayload.#isObject(input)) return null;
    const { since, records } = input;
    if (since !== null && typeof since !== "string") return null;
    if (!Array.isArray(records) || records.length > SyncPayload.MAX_RECORDS) return null;
    const parsed: StoredRecord[] = [];
    for (const record of records) {
      const valid = SyncPayload.parseRecord(record);
      if (!valid) return null;
      parsed.push(valid);
    }
    return { since, records: parsed };
  }

  static parseRecord(input: unknown): StoredRecord | null {
    if (!SyncPayload.#isObject(input)) return null;
    const { collection, id, hlc, deleted, data } = input;
    if (typeof collection !== "string" || !Collections.isName(collection)) return null;
    if (typeof id !== "string" || id.length === 0 || id.length > SyncPayload.MAX_ID_LENGTH)
      return null;
    if (typeof hlc !== "string" || typeof deleted !== "boolean") return null;
    if (deleted ? data !== null : !SyncPayload.#isObject(data) || data["id"] !== id) return null;
    return { collection: collection as CollectionName, id, hlc, deleted, data } as StoredRecord;
  }

  static #isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
}
