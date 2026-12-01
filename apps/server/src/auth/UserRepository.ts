import type { Sql } from "../db/Database.ts";

export interface UserRow {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly password_hash: string;
  readonly is_admin: boolean;
}

export interface PublicUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
}

export class UserRepository {
  readonly #db: Sql;

  constructor(db: Sql) {
    this.#db = db;
  }

  async byEmail(email: string): Promise<UserRow | undefined> {
    const rows = await this.#db.query<UserRow>("SELECT * FROM users WHERE email = $1", [email]);
    return rows[0];
  }

  async byId(id: string): Promise<UserRow | undefined> {
    const rows = await this.#db.query<UserRow>("SELECT * FROM users WHERE id = $1", [id]);
    return rows[0];
  }

  async insert(user: {
    id: string;
    email: string;
    name: string;
    passwordHash: string;
    isAdmin: boolean;
  }): Promise<boolean> {
    const rows = await this.#db.query<{ id: string }>(
      "INSERT INTO users (id, email, name, password_hash, is_admin) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING RETURNING id",
      [user.id, user.email, user.name, user.passwordHash, user.isAdmin],
    );
    return rows.length === 1;
  }

  async remove(id: string): Promise<void> {
    await this.#db.query("DELETE FROM users WHERE id = $1", [id]);
  }

  static toPublic(row: UserRow): PublicUser {
    return { id: row.id, email: row.email, name: row.name };
  }
}
