import { HexColor } from "../shared/HexColor.ts";

export const QuestStatus = {
  Active: "active",
  Completed: "completed",
} as const;
export type QuestStatus = (typeof QuestStatus)[keyof typeof QuestStatus];

export interface QuestSnapshot {
  readonly id: string;
  readonly title: string;
  readonly milestone: string;
  /** FR-42: why this quest matters / the higher goal it serves. */
  readonly why: string;
  readonly icon: string;
  readonly color: string;
  readonly status: QuestStatus;
  readonly orderKey: string;
  readonly createdAt: number;
  readonly completedAt: number | null;
}

export interface QuestDraft {
  readonly title: string;
  readonly milestone?: string;
  readonly why?: string;
  readonly icon?: string;
  readonly color: HexColor;
}

/** A quest is a goal that must move forward. Tasks linked to it are "quest work". */
export class Quest {
  readonly id: string;
  #title: string;
  #milestone: string;
  #why: string;
  #icon: string;
  #color: HexColor;
  #status: QuestStatus;
  #orderKey: string;
  readonly createdAt: number;
  #completedAt: number | null;

  private constructor(s: QuestSnapshot) {
    this.id = s.id;
    this.#title = s.title;
    this.#milestone = s.milestone;
    this.#why = s.why;
    this.#icon = s.icon;
    this.#color = HexColor.parse(s.color) ?? HexColor.of("#8a8f98");
    this.#status = s.status;
    this.#orderKey = s.orderKey;
    this.createdAt = s.createdAt;
    this.#completedAt = s.completedAt;
  }

  static create(id: string, draft: QuestDraft, orderKey: string, now: number): Quest {
    return new Quest({
      id,
      title: draft.title.trim(),
      milestone: draft.milestone?.trim() ?? "",
      why: draft.why?.trim() ?? "",
      icon: draft.icon ?? "◆",
      color: draft.color.value,
      status: QuestStatus.Active,
      orderKey,
      createdAt: now,
      completedAt: null,
    });
  }

  static fromSnapshot(snapshot: QuestSnapshot): Quest {
    return new Quest(snapshot);
  }

  get title(): string {
    return this.#title;
  }
  get milestone(): string {
    return this.#milestone;
  }
  get why(): string {
    return this.#why;
  }
  get icon(): string {
    return this.#icon;
  }
  get color(): HexColor {
    return this.#color;
  }
  get status(): QuestStatus {
    return this.#status;
  }
  get orderKey(): string {
    return this.#orderKey;
  }
  get completedAt(): number | null {
    return this.#completedAt;
  }

  isActive(): boolean {
    return this.#status === QuestStatus.Active;
  }

  /** Whether the quest still counted as active at the given instant. */
  wasActiveAt(epochMs: number): boolean {
    return this.createdAt <= epochMs && (this.#completedAt === null || this.#completedAt > epochMs);
  }

  edit(draft: QuestDraft): void {
    this.#title = draft.title.trim();
    this.#milestone = draft.milestone?.trim() ?? this.#milestone;
    this.#why = draft.why?.trim() ?? this.#why;
    this.#icon = draft.icon ?? this.#icon;
    this.#color = draft.color;
  }

  moveTo(orderKey: string): void {
    this.#orderKey = orderKey;
  }

  complete(now: number): void {
    this.#status = QuestStatus.Completed;
    this.#completedAt = now;
  }

  reopen(): void {
    this.#status = QuestStatus.Active;
    this.#completedAt = null;
  }

  toSnapshot(): QuestSnapshot {
    return {
      id: this.id,
      title: this.#title,
      milestone: this.#milestone,
      why: this.#why,
      icon: this.#icon,
      color: this.#color.value,
      status: this.#status,
      orderKey: this.#orderKey,
      createdAt: this.createdAt,
      completedAt: this.#completedAt,
    };
  }
}
