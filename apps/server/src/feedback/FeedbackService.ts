import { randomUUID } from "node:crypto";
import type { Database } from "../db/Database.ts";

export const FeedbackKind = {
  Bug: "bug",
  Feature: "feature",
  Message: "message",
} as const;
export type FeedbackKind = (typeof FeedbackKind)[keyof typeof FeedbackKind];

export const FeedbackStatus = {
  Open: "open",
  Planned: "planned",
  Done: "done",
  Declined: "declined",
} as const;
export type FeedbackStatus = (typeof FeedbackStatus)[keyof typeof FeedbackStatus];

export interface RoadmapItem {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly status: FeedbackStatus;
  readonly votes: number;
  readonly voted: boolean;
}

export interface MessageItem {
  readonly id: string;
  readonly fromAdmin: boolean;
  readonly body: string;
  readonly createdAt: number;
}

interface RoadmapRow {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly status: FeedbackStatus;
  readonly votes: string | number;
  readonly voted: boolean;
}

interface MessageRow {
  readonly id: string;
  readonly from_admin: boolean;
  readonly body: string;
  readonly created_at: Date | string;
}

/** FR-06: feature requests with voting, bug reports and a direct message thread. */
export class FeedbackService {
  static readonly MAX_TITLE = 200;
  static readonly MAX_BODY = 5_000;

  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  static isKind(value: unknown): value is FeedbackKind {
    return Object.values(FeedbackKind).includes(value as FeedbackKind);
  }

  static isStatus(value: unknown): value is FeedbackStatus {
    return Object.values(FeedbackStatus).includes(value as FeedbackStatus);
  }

  async submit(userId: string, kind: FeedbackKind, title: string, body: string): Promise<string> {
    const id = randomUUID();
    if (kind === FeedbackKind.Message) {
      await this.#db.query(
        "INSERT INTO messages (id, user_id, from_admin, body) VALUES ($1, $2, false, $3)",
        [id, userId, body.slice(0, FeedbackService.MAX_BODY)],
      );
    } else {
      await this.#db.query(
        "INSERT INTO feedback (id, user_id, kind, title, body) VALUES ($1, $2, $3, $4, $5)",
        [
          id,
          userId,
          kind,
          title.slice(0, FeedbackService.MAX_TITLE),
          body.slice(0, FeedbackService.MAX_BODY),
        ],
      );
    }
    return id;
  }

  async roadmap(userId: string): Promise<RoadmapItem[]> {
    const rows = await this.#db.query<RoadmapRow>(
      `SELECT f.id, f.title, f.body, f.status,
              (SELECT count(*) FROM votes v WHERE v.feedback_id = f.id) AS votes,
              EXISTS (SELECT 1 FROM votes v WHERE v.feedback_id = f.id AND v.user_id = $1) AS voted
       FROM feedback f
       WHERE f.kind = 'feature' AND f.status <> 'declined'
       ORDER BY votes DESC, f.created_at DESC
       LIMIT 200`,
      [userId],
    );
    return rows.map((r) => ({ ...r, votes: Number(r.votes) }));
  }

  /** Toggles the user's vote. */
  async vote(userId: string, feedbackId: string): Promise<RoadmapItem | undefined> {
    await this.#db.transaction(async (tx) => {
      const removed = await tx.query<{ user_id: string }>(
        "DELETE FROM votes WHERE feedback_id = $1 AND user_id = $2 RETURNING user_id",
        [feedbackId, userId],
      );
      if (removed.length === 0) {
        await tx.query(
          "INSERT INTO votes (feedback_id, user_id) SELECT id, $2 FROM feedback WHERE id = $1 AND kind = 'feature' ON CONFLICT DO NOTHING",
          [feedbackId, userId],
        );
      }
    });
    return (await this.roadmap(userId)).find((item) => item.id === feedbackId);
  }

  async messages(userId: string): Promise<MessageItem[]> {
    const rows = await this.#db.query<MessageRow>(
      "SELECT id, from_admin, body, created_at FROM messages WHERE user_id = $1 ORDER BY created_at LIMIT 500",
      [userId],
    );
    return rows.map((r) => ({
      id: r.id,
      fromAdmin: r.from_admin,
      body: r.body,
      createdAt: new Date(r.created_at).getTime(),
    }));
  }

  async reply(toUserId: string, body: string): Promise<void> {
    await this.#db.query(
      "INSERT INTO messages (id, user_id, from_admin, body) VALUES ($1, $2, true, $3)",
      [randomUUID(), toUserId, body.slice(0, FeedbackService.MAX_BODY)],
    );
  }

  async setStatus(feedbackId: string, status: FeedbackStatus): Promise<void> {
    await this.#db.query("UPDATE feedback SET status = $2 WHERE id = $1", [feedbackId, status]);
  }
}
