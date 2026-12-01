import type { Task } from "../domain/Task.ts";
import type { Duration } from "../shared/Duration.ts";
import type { TimeTracker } from "./TimeTracker.ts";

export const FocusStateKind = {
  Idle: "idle",
  Running: "running",
  Paused: "paused",
} as const;
export type FocusStateKind = (typeof FocusStateKind)[keyof typeof FocusStateKind];

export const FocusAction = {
  Start: "start",
  Pause: "pause",
  Resume: "resume",
} as const;
export type FocusAction = (typeof FocusAction)[keyof typeof FocusAction];

/** State pattern: what the primary timer button does depends on the timer state (FR-22). */
interface FocusState {
  readonly kind: FocusStateKind;
  readonly action: FocusAction;
  press(timer: FocusTimer): void;
}

class IdleState implements FocusState {
  readonly kind = FocusStateKind.Idle;
  readonly action = FocusAction.Start;
  press(timer: FocusTimer): void {
    timer.tracker.start(timer.task);
  }
}

class RunningState implements FocusState {
  readonly kind = FocusStateKind.Running;
  readonly action = FocusAction.Pause;
  press(timer: FocusTimer): void {
    timer.tracker.stop();
  }
}

class PausedState implements FocusState {
  readonly kind = FocusStateKind.Paused;
  readonly action = FocusAction.Resume;
  press(timer: FocusTimer): void {
    timer.tracker.start(timer.task);
  }
}

/**
 * Focus timer for one task. The state is derived from the persisted time
 * entries, so every device shows the same state after a sync.
 */
export class FocusTimer {
  static readonly #IDLE = new IdleState();
  static readonly #RUNNING = new RunningState();
  static readonly #PAUSED = new PausedState();

  readonly task: Task;
  readonly tracker: TimeTracker;

  constructor(task: Task, tracker: TimeTracker) {
    this.task = task;
    this.tracker = tracker;
  }

  get state(): FocusState {
    if (this.tracker.isRunningFor(this.task.id)) return FocusTimer.#RUNNING;
    return this.tracker.entriesFor(this.task.id).length > 0 ? FocusTimer.#PAUSED : FocusTimer.#IDLE;
  }

  get elapsed(): Duration {
    return this.tracker.trackedFor(this.task.id);
  }

  press(): void {
    this.state.press(this);
  }
}
