import type { Result } from "@aplomb/core";
import type { ApiClient, ApiError } from "./ApiClient.ts";

export const FeedbackKind = {
  Bug: "bug",
  Feature: "feature",
  Message: "message",
} as const;
export type FeedbackKind = (typeof FeedbackKind)[keyof typeof FeedbackKind];

export interface RoadmapItem {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly status: "open" | "planned" | "done" | "declined";
  readonly votes: number;
  readonly voted: boolean;
}

export interface Message {
  readonly id: string;
  readonly fromAdmin: boolean;
  readonly body: string;
  readonly createdAt: number;
}

/** FR-06: feature requests with voting, bug reports and a message thread. */
export class FeedbackApi {
  readonly #api: ApiClient;

  constructor(api: ApiClient) {
    this.#api = api;
  }

  submit(
    kind: FeedbackKind,
    title: string,
    body: string,
  ): Promise<Result<{ id: string }, ApiError>> {
    return this.#api.post("/api/feedback", { kind, title, body });
  }

  roadmap(): Promise<Result<RoadmapItem[], ApiError>> {
    return this.#api.get("/api/roadmap");
  }

  vote(id: string): Promise<Result<RoadmapItem, ApiError>> {
    return this.#api.post(`/api/roadmap/${encodeURIComponent(id)}/vote`, {});
  }

  messages(): Promise<Result<Message[], ApiError>> {
    return this.#api.get("/api/messages");
  }
}
