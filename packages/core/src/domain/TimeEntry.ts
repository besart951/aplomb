import { Duration } from "../shared/Duration.ts";

export const TimeEntrySource = {
  Timer: "timer",
  Manual: "manual",
} as const;
export type TimeEntrySource = (typeof TimeEntrySource)[keyof typeof TimeEntrySource];

export interface TimeEntrySnapshot {
  readonly id: string;
  readonly taskId: string;
  /** Quest at the time of tracking (DR-01: history stays stable when the task is re-assigned). */
  readonly questId: string | null;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly source: TimeEntrySource;
  /** Set when a timer entry was corrected by hand (FR-43). */
  readonly edited: boolean;
}

/** One segment of tracked work, from start to pause/complete (DR-02). */
export class TimeEntry {
  /** FR-19: shorter segments are discarded. */
  static readonly MIN_DURATION = Duration.ofMinutes(1);

  readonly id: string;
  readonly taskId: string;
  readonly questId: string | null;
  #startedAt: number;
  #endedAt: number | null;
  readonly source: TimeEntrySource;
  #edited: boolean;

  private constructor(s: TimeEntrySnapshot) {
    this.id = s.id;
    this.taskId = s.taskId;
    this.questId = s.questId;
    this.#startedAt = s.startedAt;
    this.#endedAt = s.endedAt;
    this.source = s.source;
    this.#edited = s.edited;
  }

  static start(id: string, taskId: string, questId: string | null, now: number): TimeEntry {
    return new TimeEntry({
      id,
      taskId,
      questId,
      startedAt: now,
      endedAt: null,
      source: TimeEntrySource.Timer,
      edited: false,
    });
  }

  static manual(
    id: string,
    taskId: string,
    questId: string | null,
    startedAt: number,
    endedAt: number,
  ): TimeEntry {
    return new TimeEntry({
      id,
      taskId,
      questId,
      startedAt: Math.min(startedAt, endedAt),
      endedAt: Math.max(startedAt, endedAt),
      source: TimeEntrySource.Manual,
      edited: false,
    });
  }

  static fromSnapshot(snapshot: TimeEntrySnapshot): TimeEntry {
    return new TimeEntry(snapshot);
  }

  get startedAt(): number {
    return this.#startedAt;
  }
  get endedAt(): number | null {
    return this.#endedAt;
  }
  get edited(): boolean {
    return this.#edited;
  }

  isRunning(): boolean {
    return this.#endedAt === null;
  }

  /** Counted as hand-made time in the review (FR-46). */
  isManual(): boolean {
    return this.source === TimeEntrySource.Manual || this.#edited;
  }

  duration(now: number): Duration {
    return Duration.between(this.#startedAt, this.#endedAt ?? now);
  }

  /** End instant, or `now` while running. */
  endOr(now: number): number {
    return this.#endedAt ?? now;
  }

  stop(at: number): void {
    if (this.#endedAt === null) this.#endedAt = Math.max(at, this.#startedAt);
  }

  /** Correction by hand: moves start and end (FR-43). */
  retime(startedAt: number, endedAt: number): void {
    this.#startedAt = Math.min(startedAt, endedAt);
    this.#endedAt = Math.max(startedAt, endedAt);
    this.#edited = true;
  }

  isTooShort(now: number): boolean {
    return this.duration(now).compareTo(TimeEntry.MIN_DURATION) < 0;
  }

  toSnapshot(): TimeEntrySnapshot {
    return {
      id: this.id,
      taskId: this.taskId,
      questId: this.questId,
      startedAt: this.#startedAt,
      endedAt: this.#endedAt,
      source: this.source,
      edited: this.#edited,
    };
  }
}
