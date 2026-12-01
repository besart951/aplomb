import type { Task } from "../domain/Task.ts";
import { TimeEntry } from "../domain/TimeEntry.ts";
import type { QueueStrategy } from "../planning/TaskQueue.ts";
import { TaskQueue } from "../planning/TaskQueue.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import { FocusTimer } from "../timer/FocusTimer.ts";
import { IdlePolicy } from "../timer/IdlePolicy.ts";
import { TimeTracker } from "../timer/TimeTracker.ts";
import type { AppContext } from "./Context.ts";
import type { SettingsService } from "./SettingsService.ts";
import type { TaskService } from "./TaskService.ts";

/** Facade for focus mode and time tracking (FR-20 … FR-23, FR-43, OOS-03). */
export class TrackingService {
  readonly tracker: TimeTracker;
  readonly #ctx: AppContext;
  readonly #tasks: TaskService;
  readonly #settings: SettingsService;
  readonly #queue: TaskQueue;
  readonly #idle = new IdlePolicy();

  constructor(
    ctx: AppContext,
    tasks: TaskService,
    settings: SettingsService,
    strategy: QueueStrategy,
  ) {
    this.#ctx = ctx;
    this.#tasks = tasks;
    this.#settings = settings;
    this.#queue = new TaskQueue(strategy);
    this.tracker = new TimeTracker(ctx.repos.timeEntries, ctx.clock, ctx.ids);
  }

  focus(task: Task): FocusTimer {
    return new FocusTimer(task, this.tracker);
  }

  queue(day: LocalDate): Task[] {
    return this.#queue.for(day, this.#tasks.all());
  }

  nextAfter(day: LocalDate, taskId?: string): Task | undefined {
    return this.#queue.next(day, this.#tasks.all(), taskId);
  }

  mustDone(day: LocalDate): boolean {
    return this.#queue.mustDone(day, this.#tasks.all());
  }

  /** FR-23: stop, complete, and hand over the next task of the queue (timer not started). */
  completeAndNext(taskId: string, day: LocalDate): Task | undefined {
    this.#ctx.store.batch(() => {
      if (this.tracker.isRunningFor(taskId)) this.tracker.stop();
      this.#tasks.complete(taskId);
    });
    return this.nextAfter(day, taskId);
  }

  /** "Later": stop the timer and move the task to the end of the day. */
  deferAndNext(taskId: string, day: LocalDate): Task | undefined {
    this.#ctx.store.batch(() => {
      if (this.tracker.isRunningFor(taskId)) this.tracker.stop();
      this.#tasks.defer(taskId, day);
    });
    return this.nextAfter(day, taskId);
  }

  shouldPromptIdle(lastActivityAt: number): boolean {
    return this.#idle.shouldPrompt(
      this.tracker.running(),
      lastActivityAt,
      this.#ctx.now(),
      this.#settings.current().idlePrompt,
    );
  }

  entries(): TimeEntry[] {
    return this.#ctx.repos.timeEntries.all();
  }

  addManual(taskId: string, startedAt: number, endedAt: number): TimeEntry | undefined {
    const task = this.#tasks.get(taskId);
    if (!task) return undefined;
    const entry = TimeEntry.manual(this.#ctx.ids.next(), task.id, task.questId, startedAt, endedAt);
    this.#ctx.repos.timeEntries.save(entry);
    return entry;
  }

  retime(entryId: string, startedAt: number, endedAt: number): void {
    const entry = this.#ctx.repos.timeEntries.get(entryId);
    if (!entry || entry.isRunning()) return;
    entry.retime(startedAt, endedAt);
    this.#ctx.repos.timeEntries.save(entry);
  }

  removeEntry(entryId: string): void {
    this.#ctx.repos.timeEntries.remove(entryId);
  }
}
