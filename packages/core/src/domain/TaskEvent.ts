export const TaskEventKind = {
  Created: "created",
  Scheduled: "scheduled",
  Pooled: "pooled",
  Completed: "completed",
  Reopened: "reopened",
} as const;
export type TaskEventKind = (typeof TaskEventKind)[keyof typeof TaskEventKind];

/** DR-04: append-only log entry of what happened to a task. */
export interface TaskEventSnapshot {
  readonly id: string;
  readonly taskId: string;
  readonly kind: TaskEventKind;
  /** Target day for `scheduled`, pool date for `pooled`. */
  readonly day: string | null;
  /** True when the move pushed the task later than it was planned. */
  readonly postponed: boolean;
  readonly at: number;
}

/** What a task transition produced; the service turns it into a {@link TaskEventSnapshot}. */
export interface TaskTransition {
  readonly kind: TaskEventKind;
  readonly day: string | null;
  readonly postponed: boolean;
}
