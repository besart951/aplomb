import type { Sql } from "../db/Database.ts";

export class SessionRepository {
  readonly #db: Sql;

  constructor(db: Sql) {
    this.#db = db;
  }

  async create(tokenHash: string, userId: string, expiresAt: Date): Promise<void> {
    await this.#db.query(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
      [tokenHash, userId, expiresAt.toISOString()],
    );
  }

  async userIdFor(tokenHash: string): Promise<string | undefined> {
    const rows = await this.#db.query<{ user_id: string }>(
      "SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now()",
      [tokenHash],
    );
    return rows[0]?.user_id;
  }

  async remove(tokenHash: string): Promise<void> {
    await this.#db.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
  }

  async purgeExpired(): Promise<void> {
    await this.#db.query("DELETE FROM sessions WHERE expires_at <= now()");
  }
}
