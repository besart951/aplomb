import type { CollectionName, StoredRecord, SyncRequest, SyncResponse } from "@aplomb/core";
import type { Database, Sql } from "../db/Database.ts";

interface RecordRow {
  readonly collection: CollectionName;
  readonly id: string;
  readonly hlc: string;
  readonly deleted: boolean;
  readonly data: unknown;
  readonly seq: string | number;
}

/**
 * Server side of the record sync (NFR-02). Records are stored opaquely per user;
 * a newer hybrid timestamp wins. Writes of one user are serialized with an
 * advisory lock so sequence numbers commit in order and pulls never skip a change.
 */
export class SyncService {
  static readonly PAGE = 2_000;

  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  async exchange(userId: string, request: SyncRequest): Promise<SyncResponse> {
    return this.#db.transaction(async (tx) => {
      await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [userId]);
      for (const record of request.records) await SyncService.#upsert(tx, userId, record);
      return SyncService.#pull(tx, userId, request.since);
    });
  }

  static async #upsert(tx: Sql, userId: string, record: StoredRecord): Promise<void> {
    await tx.query(
      `INSERT INTO records (user_id, collection, id, hlc, deleted, data)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (user_id, collection, id) DO UPDATE
         SET hlc = EXCLUDED.hlc, deleted = EXCLUDED.deleted, data = EXCLUDED.data, seq = nextval('record_seq')
         WHERE records.hlc < EXCLUDED.hlc`,
      [
        userId,
        record.collection,
        record.id,
        record.hlc,
        record.deleted,
        record.data === null ? null : JSON.stringify(record.data),
      ],
    );
  }

  static async #pull(tx: Sql, userId: string, since: string | null): Promise<SyncResponse> {
    const after = since !== null && /^\d+$/.test(since) ? since : "0";
    const rows = await tx.query<RecordRow>(
      `SELECT collection, id, hlc, deleted, data, seq FROM records
       WHERE user_id = $1 AND seq > $2::bigint ORDER BY seq LIMIT $3`,
      [userId, after, SyncService.PAGE + 1],
    );
    const page = rows.slice(0, SyncService.PAGE);
    const last = page.at(-1);
    return {
      cursor: last ? String(last.seq) : after,
      more: rows.length > SyncService.PAGE,
      records: page.map((row) => ({
        collection: row.collection,
        id: row.id,
        hlc: row.hlc,
        deleted: row.deleted,
        data: SyncService.#json(row.data),
      })) as StoredRecord[],
    };
  }

  static #json(value: unknown): unknown {
    return typeof value === "string" ? JSON.parse(value) : value;
  }
}
