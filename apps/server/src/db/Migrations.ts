import type { Database } from "./Database.ts";

interface Migration {
  readonly id: number;
  readonly sql: string;
}

/** Ordered schema migrations, applied once each inside a transaction. */
export class Migrations {
  static readonly ALL: readonly Migration[] = [
    {
      id: 1,
      sql: `
        CREATE TABLE users (
          id uuid PRIMARY KEY,
          email text NOT NULL UNIQUE,
          name text NOT NULL DEFAULT '',
          password_hash text NOT NULL,
          is_admin boolean NOT NULL DEFAULT false,
          created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE sessions (
          token_hash text PRIMARY KEY,
          user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at timestamptz NOT NULL DEFAULT now(),
          expires_at timestamptz NOT NULL
        );
        CREATE INDEX sessions_user ON sessions(user_id);
        CREATE SEQUENCE record_seq;
        CREATE TABLE records (
          user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          collection text NOT NULL,
          id text NOT NULL,
          hlc text NOT NULL,
          deleted boolean NOT NULL,
          data jsonb,
          seq bigint NOT NULL DEFAULT nextval('record_seq'),
          PRIMARY KEY (user_id, collection, id)
        );
        CREATE INDEX records_user_seq ON records(user_id, seq);
        CREATE TABLE feedback (
          id uuid PRIMARY KEY,
          user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          kind text NOT NULL,
          title text NOT NULL,
          body text NOT NULL,
          status text NOT NULL DEFAULT 'open',
          created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE votes (
          feedback_id uuid NOT NULL REFERENCES feedback(id) ON DELETE CASCADE,
          user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          PRIMARY KEY (feedback_id, user_id)
        );
        CREATE TABLE messages (
          id uuid PRIMARY KEY,
          user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          from_admin boolean NOT NULL,
          body text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX messages_user ON messages(user_id, created_at);
      `,
    },
  ];

  static async apply(db: Database): Promise<number[]> {
    await db.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (id integer PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
    );
    const done = new Set(
      (await db.query<{ id: number }>("SELECT id FROM schema_migrations")).map((r) => Number(r.id)),
    );
    const applied: number[] = [];
    for (const migration of Migrations.ALL) {
      if (done.has(migration.id)) continue;
      await db.transaction(async (tx) => {
        for (const statement of migration.sql
          .split(";")
          .map((s) => s.trim())
          .filter(Boolean)) {
          await tx.query(statement);
        }
        await tx.query("INSERT INTO schema_migrations (id) VALUES ($1)", [migration.id]);
      });
      applied.push(migration.id);
    }
    return applied;
  }
}
