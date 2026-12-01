import { PGlite } from "@electric-sql/pglite";
import type { Database, Sql } from "../src/db/Database.ts";

/** In-process Postgres for tests. */
export class PgliteDatabase implements Database {
  readonly #db = new PGlite();

  async query<T extends object>(text: string, params: readonly unknown[] = []): Promise<T[]> {
    return (await this.#db.query<T>(text, [...params])).rows;
  }

  async transaction<T>(work: (tx: Sql) => Promise<T>): Promise<T> {
    return this.#db.transaction((tx) =>
      work({
        query: async <R extends object>(text: string, params: readonly unknown[] = []) =>
          (await tx.query<R>(text, [...params])).rows,
      }),
    );
  }

  async close(): Promise<void> {
    await this.#db.close();
  }
}
