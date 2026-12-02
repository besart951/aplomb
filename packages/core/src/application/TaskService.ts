import { Task } from "../domain/Task.ts";
import { TaskEventKind, type TaskTransition } from "../domain/TaskEvent.ts";
import { TaskPlacement } from "../domain/TaskPlacement.ts";
import { CompletionOrder } from "../planning/CompletionOrder.ts";
import { OrderKeys } from "../planning/OrderKeys.ts";
import { ExhaustiveCheck } from "../shared/ExhaustiveCheck.ts";
import type { DateRange } from "../shared/DateRange.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import { Results, type Result } from "../shared/Result.ts";
import type { AppContext } from "./Context.ts";
import { AppErrorKind, type AppError } from "./Errors.ts";

export type Destination =
  | { readonly kind: "pool" }
  | { readonly kind: "day"; readonly day: LocalDate };

export const InsertPosition = {
  Top: "top",
  Bottom: "bottom",
} as const;
export type InsertPosition = (typeof InsertPosition)[keyof typeof InsertPosition];

export interface NewTaskInput {
  readonly title: string;
  readonly questId: string | null;
  readonly destination: Destination;
  readonly position: InsertPosition;
}

/** Neighbours after a drag-and-drop; null at the start/end of the list. */
export interface DropSlot {
  readonly destination: Destination;
  readonly beforeId: string | null;
  readonly afterId: string | null;
}

/** Facade for planning: days, pool, ordering, completion (FR-07 … FR-18, FR-45). */
export class TaskService {
  readonly #ctx: AppContext;

  constructor(ctx: AppContext) {
    this.#ctx = ctx;
  }

  get(id: string): Task | undefined {
    return this.#ctx.repos.tasks.get(id);
  }

  all(): Task[] {
    return this.#ctx.repos.tasks.all();
  }

  /** Tasks of a day; completed ones stay, at the bottom. */
  on(day: LocalDate): Task[] {
    return CompletionOrder.sorted(this.all().filter((t) => t.placement.isOn(day)));
  }

  pool(): Task[] {
    return OrderKeys.sorted(this.all().filter((t) => t.isInPool() && !t.isDone()));
  }

  /** The pool as shown on the board: open tasks, then those finished today at the bottom. */
  poolWithFinished(today: LocalDate): Task[] {
    const finishedToday = (t: Task) =>
      t.completedAt !== null && this.#ctx.calendar.dateOf(t.completedAt).equals(today);
    return CompletionOrder.sorted(
      this.all().filter((t) => t.isInPool() && (!t.isDone() || finishedToday(t))),
    );
  }

  add(input: NewTaskInput): Result<Task, AppError> {
    if (input.title.trim().length === 0) return Results.err({ kind: AppErrorKind.EmptyTitle });
    const siblings = this.#siblings(input.destination, input.questId !== null);
    const orderKey =
      input.position === InsertPosition.Top ? OrderKeys.first(siblings) : OrderKeys.last(siblings);
    const task = Task.create({
      id: this.#ctx.ids.next(),
      title: input.title,
      questId: input.questId,
      placement: this.#placement(input.destination),
      orderKey,
      now: this.#ctx.now(),
    });
    this.#ctx.store.batch(() => {
      this.#ctx.repos.tasks.save(task);
      this.#log(task, { kind: TaskEventKind.Created, day: null, postponed: false });
    });
    return Results.ok(task);
  }

  rename(id: string, title: string): void {
    this.#update(id, (task) => task.rename(title));
  }

  assignQuest(id: string, questId: string | null): void {
    this.#update(id, (task) => task.assignQuest(questId));
  }

  /** Completing twice keeps the first completion time (you may keep working on a finished task). */
  complete(id: string): void {
    if (this.get(id)?.isDone()) return;
    this.#transition(id, (task) => task.complete(this.#ctx.now()));
  }

  reopen(id: string): void {
    this.#transition(id, (task) => task.reopen());
  }

  toggle(id: string): void {
    const task = this.get(id);
    if (task?.isDone()) this.reopen(id);
    else this.complete(id);
  }

  remove(id: string): void {
    this.#ctx.repos.tasks.remove(id);
  }

  /** Drag-and-drop between days, the pool, and within a list (FR-10). */
  drop(id: string, slot: DropSlot): void {
    const before = slot.beforeId ? this.get(slot.beforeId) : undefined;
    const after = slot.afterId ? this.get(slot.afterId) : undefined;
    const orderKey = OrderKeys.between(before?.orderKey ?? null, after?.orderKey ?? null);
    this.#transition(id, (task) => this.#moveTask(task, slot.destination, orderKey));
  }

  /** "Later" in focus mode: to the end of the day's section, counted as postponed. */
  defer(id: string, day: LocalDate): void {
    const task = this.get(id);
    if (!task) return;
    const orderKey = OrderKeys.last(this.#siblings({ kind: "day", day }, task.isQuestWork()));
    this.#transition(id, (t) => t.deferWithinDay(orderKey));
  }

  /** FR-07 decision: unfinished tasks of past days go back to the pool. */
  rollOver(today: LocalDate): number {
    const stale = this.all().filter(
      (t) => !t.isDone() && !t.isInPool() && t.placement.date.isBefore(today),
    );
    this.#ctx.store.batch(() => {
      for (const task of stale) {
        const orderKey = OrderKeys.last(this.pool());
        this.#log(task, task.moveToPool(today, orderKey));
        this.#ctx.repos.tasks.save(task);
      }
    });
    return stale.length;
  }

  /** FR-11: creates the instances of recurring tasks for the given days (idempotent across devices). */
  materializeRecurring(days: DateRange): void {
    const templates = this.#ctx.repos.recurring.all().filter((r) => r.active);
    this.#ctx.store.batch(() => {
      for (const day of days.toArray()) {
        for (const template of templates) {
          const id = template.instanceId(day);
          if (!template.occursOn(day) || this.#ctx.repos.tasks.known(id)) continue;
          const task = Task.create({
            id,
            title: template.title,
            questId: template.questId,
            placement: TaskPlacement.day(day),
            orderKey: OrderKeys.last(
              this.#siblings({ kind: "day", day }, template.questId !== null),
            ),
            now: this.#ctx.now(),
            recurringId: template.id,
          });
          this.#ctx.repos.tasks.save(task);
        }
      }
    });
  }

  #moveTask(task: Task, destination: Destination, orderKey: string): TaskTransition {
    switch (destination.kind) {
      case "pool":
        return task.moveToPool(this.#ctx.today(), orderKey);
      case "day":
        return task.scheduleOn(destination.day, orderKey);
      default:
        return ExhaustiveCheck.never(destination);
    }
  }

  #placement(destination: Destination): TaskPlacement {
    switch (destination.kind) {
      case "pool":
        return TaskPlacement.pool(this.#ctx.today());
      case "day":
        return TaskPlacement.day(destination.day);
      default:
        return ExhaustiveCheck.never(destination);
    }
  }

  #siblings(destination: Destination, questWork: boolean): Task[] {
    const list = destination.kind === "pool" ? this.pool() : this.on(destination.day);
    return list.filter((t) => t.isQuestWork() === questWork);
  }

  #update(id: string, change: (task: Task) => void): void {
    const task = this.get(id);
    if (!task) return;
    change(task);
    this.#ctx.repos.tasks.save(task);
  }

  #transition(id: string, change: (task: Task) => TaskTransition): void {
    const task = this.get(id);
    if (!task) return;
    this.#ctx.store.batch(() => {
      const transition = change(task);
      this.#ctx.repos.tasks.save(task);
      this.#log(task, transition);
    });
  }

  #log(task: Task, transition: TaskTransition): void {
    this.#ctx.repos.taskEvents.save({
      id: this.#ctx.ids.next(),
      taskId: task.id,
      kind: transition.kind,
      day: transition.day,
      postponed: transition.postponed,
      at: this.#ctx.now(),
    });
  }
}
