import { DateRange, ExhaustiveCheck, LocalDate, UndoLabel, type Task } from "@aplomb/core";
import { SortableBoard, type DropTarget } from "#lib/dnd/SortableBoard.ts";
import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";

export const PoolSort = {
  Manual: "manual",
  Age: "age",
  Postponed: "postponed",
} as const;
export type PoolSort = (typeof PoolSort)[keyof typeof PoolSort];

/** View model of the week board with the pool (FR-07 … FR-11, FR-45). */
export class PlanView {
  static readonly POOL_ZONE = "pool";
  static readonly VISIBLE_DAYS = 6;

  readonly board: SortableBoard;
  start = $state<LocalDate>(LocalDate.parse("2000-01-01"));
  poolSort = $state<PoolSort>(PoolSort.Manual);
  readonly #rt: AppRuntime;

  constructor(rt: AppRuntime) {
    this.#rt = rt;
    this.start = rt.today.minusDays(1);
    this.board = new SortableBoard(
      (target) => this.#drop(target),
      (label, position) => rt.announce(rt.i18n.t("task.moved", { title: label, position })),
    );
  }

  readonly range = $derived(DateRange.days(this.start, PlanView.VISIBLE_DAYS));

  readonly days = $derived.by(() => {
    const rt = this.#rt;
    return rt.read(() =>
      this.range.toArray().map((date) => ({ date, tasks: rt.ws.tasks.on(date) })),
    );
  });

  readonly pool = $derived.by(() => {
    const rt = this.#rt;
    return rt.read(() => this.#sortPool(rt.ws.tasks.poolWithFinished(rt.today)));
  });

  showToday(): void {
    this.start = this.#rt.today.minusDays(1);
  }

  readonly poolOpenCount = $derived(this.pool.filter((t) => !t.isDone()).length);

  shift(days: number): void {
    this.start = this.start.plusDays(days);
  }

  isPast(date: LocalDate): boolean {
    return date.isBefore(this.#rt.today);
  }

  /** Sorts the open tasks; finished ones keep their place at the bottom. */
  #sortPool(tasks: Task[]): Task[] {
    const open = tasks.filter((t) => !t.isDone());
    return [...this.#sortOpen(open), ...tasks.filter((t) => t.isDone())];
  }

  #sortOpen(tasks: Task[]): Task[] {
    const today = this.#rt.today;
    switch (this.poolSort) {
      case PoolSort.Manual:
        return tasks;
      case PoolSort.Age:
        return [...tasks].sort((a, b) => b.daysInPool(today) - a.daysInPool(today));
      case PoolSort.Postponed:
        return [...tasks].sort((a, b) => b.postponeCount - a.postponeCount);
      default:
        return ExhaustiveCheck.never(this.poolSort);
    }
  }

  /** Moving to another day or the pool is undoable (toast); reordering within a list is not worth a toast. */
  #drop(target: DropTarget): void {
    const task = this.#rt.ws.tasks.get(target.itemId);
    if (!task) return;
    const day = LocalDate.tryParse(target.zoneId);
    const move = () =>
      this.#rt.ws.tasks.drop(task.id, {
        destination: day ? { kind: "day", day } : { kind: "pool" },
        beforeId: target.beforeId,
        afterId: target.afterId,
      });
    const sameList = day ? task.placement.isOn(day) : task.isInPool();
    if (sameList) move();
    else this.#rt.perform(UndoLabel.TaskMoved, task.title, move);
  }
}
