import type { LocalDate } from "../shared/LocalDate.ts";
import { TaskEventKind, type TaskTransition } from "./TaskEvent.ts";
import { TaskPlacement, type TaskPlacementSnapshot } from "./TaskPlacement.ts";

export interface TaskSnapshot {
  readonly id: string;
  readonly title: string;
  readonly questId: string | null;
  readonly placement: TaskPlacementSnapshot;
  readonly orderKey: string;
  readonly createdAt: number;
  readonly completedAt: number | null;
  readonly postponeCount: number;
  readonly recurringId: string | null;
}

export interface NewTask {
  readonly id: string;
  readonly title: string;
  readonly questId: string | null;
  readonly placement: TaskPlacement;
  readonly orderKey: string;
  readonly now: number;
  readonly recurringId?: string;
}

/**
 * A unit of work planned on a day or waiting in the pool. Tasks with a quest are
 * quest work (must); tasks without one are bonus.
 */
export class Task {
  readonly id: string;
  #title: string;
  #questId: string | null;
  #placement: TaskPlacement;
  #orderKey: string;
  readonly createdAt: number;
  #completedAt: number | null;
  #postponeCount: number;
  readonly recurringId: string | null;

  private constructor(s: TaskSnapshot) {
    this.id = s.id;
    this.#title = s.title;
    this.#questId = s.questId;
    this.#placement = TaskPlacement.fromSnapshot(s.placement);
    this.#orderKey = s.orderKey;
    this.createdAt = s.createdAt;
    this.#completedAt = s.completedAt;
    this.#postponeCount = s.postponeCount;
    this.recurringId = s.recurringId;
  }

  static create(input: NewTask): Task {
    return new Task({
      id: input.id,
      title: input.title.trim(),
      questId: input.questId,
      placement: input.placement.toSnapshot(),
      orderKey: input.orderKey,
      createdAt: input.now,
      completedAt: null,
      postponeCount: 0,
      recurringId: input.recurringId ?? null,
    });
  }

  static fromSnapshot(snapshot: TaskSnapshot): Task {
    return new Task(snapshot);
  }

  get title(): string {
    return this.#title;
  }
  get questId(): string | null {
    return this.#questId;
  }
  get placement(): TaskPlacement {
    return this.#placement;
  }
  get orderKey(): string {
    return this.#orderKey;
  }
  get completedAt(): number | null {
    return this.#completedAt;
  }
  get postponeCount(): number {
    return this.#postponeCount;
  }

  isQuestWork(): boolean {
    return this.#questId !== null;
  }

  isDone(): boolean {
    return this.#completedAt !== null;
  }

  isOpenOn(day: LocalDate): boolean {
    return !this.isDone() && this.#placement.isOn(day);
  }

  isInPool(): boolean {
    return this.#placement.isPool();
  }

  /** FR-45: days since the task last entered the pool. */
  daysInPool(today: LocalDate): number {
    return this.#placement.isPool() ? Math.max(0, this.#placement.date.daysUntil(today)) : 0;
  }

  rename(title: string): void {
    const trimmed = title.trim();
    if (trimmed.length > 0) this.#title = trimmed;
  }

  assignQuest(questId: string | null): void {
    this.#questId = questId;
  }

  reorder(orderKey: string): void {
    this.#orderKey = orderKey;
  }

  /** Plans the task on a day. Moving it to a later day than planned counts as postponing. */
  scheduleOn(day: LocalDate, orderKey: string): TaskTransition {
    const postponed = this.#isPlannedBefore(day);
    if (postponed) this.#postponeCount += 1;
    this.#placement = TaskPlacement.day(day);
    this.#orderKey = orderKey;
    return { kind: TaskEventKind.Scheduled, day: day.toString(), postponed };
  }

  /**
   * Puts the task (back) into the pool. Leaving a planned day counts as postponing;
   * moving within the pool only reorders and keeps the pool date.
   */
  moveToPool(today: LocalDate, orderKey: string): TaskTransition {
    this.#orderKey = orderKey;
    if (this.#placement.isPool()) {
      return { kind: TaskEventKind.Pooled, day: this.#placement.date.toString(), postponed: false };
    }
    const postponed = !this.isDone();
    if (postponed) this.#postponeCount += 1;
    this.#placement = TaskPlacement.pool(today);
    return { kind: TaskEventKind.Pooled, day: today.toString(), postponed };
  }

  /** "Later" in focus mode: stays on the day, goes to the end, counts as postponing. */
  deferWithinDay(orderKey: string): TaskTransition {
    this.#postponeCount += 1;
    this.#orderKey = orderKey;
    return {
      kind: TaskEventKind.Scheduled,
      day: this.#placement.date.toString(),
      postponed: true,
    };
  }

  complete(now: number): TaskTransition {
    this.#completedAt = now;
    return { kind: TaskEventKind.Completed, day: null, postponed: false };
  }

  reopen(): TaskTransition {
    this.#completedAt = null;
    return { kind: TaskEventKind.Reopened, day: null, postponed: false };
  }

  #isPlannedBefore(day: LocalDate): boolean {
    return !this.#placement.isPool() && this.#placement.date.isBefore(day) && !this.isDone();
  }

  toSnapshot(): TaskSnapshot {
    return {
      id: this.id,
      title: this.#title,
      questId: this.#questId,
      placement: this.#placement.toSnapshot(),
      orderKey: this.#orderKey,
      createdAt: this.createdAt,
      completedAt: this.#completedAt,
      postponeCount: this.#postponeCount,
      recurringId: this.recurringId,
    };
  }
}
