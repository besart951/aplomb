import postgres from "postgres";
import type { Database, Sql } from "./Database.ts";

type Client = ReturnType<typeof postgres>;
type Param = postgres.ParameterOrJSON<never>;

/** Production adapter on top of the `postgres` driver. */
export class PostgresDatabase implements Database {
  readonly #sql: Client;

  constructor(url: string) {
    this.#sql = postgres(url, { max: 10, idle_timeout: 30, onnotice: () => {} });
  }

  async query<T extends object>(text: string, params: readonly unknown[] = []): Promise<T[]> {
    return (await this.#sql.unsafe(text, params as Param[])) as unknown as T[];
  }

  async transaction<T>(work: (tx: Sql) => Promise<T>): Promise<T> {
    const result = await this.#sql.begin((tx) =>
      work({
        query: async <R extends object>(text: string, params: readonly unknown[] = []) =>
          (await tx.unsafe(text, params as Param[])) as unknown as R[],
      }),
    );
    return result as T;
  }

  async close(): Promise<void> {
    await this.#sql.end({ timeout: 5 });
  }
}
