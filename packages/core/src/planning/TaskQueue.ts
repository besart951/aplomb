import type { Task } from "../domain/Task.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import { OrderKeys } from "./OrderKeys.ts";

/** Decides the order in which the open tasks of a day are worked through. */
export interface QueueStrategy {
  order(openTasks: readonly Task[]): Task[];
}

/** FR-23 decision: quest work (must) first, then bonus; each section in its own order. */
export class QuestFirstStrategy implements QueueStrategy {
  order(openTasks: readonly Task[]): Task[] {
    const questWork = openTasks.filter((t) => t.isQuestWork());
    const bonus = openTasks.filter((t) => !t.isQuestWork());
    return [...OrderKeys.sorted(questWork), ...OrderKeys.sorted(bonus)];
  }
}

/** The day's work queue as seen by focus mode. */
export class TaskQueue {
  readonly #strategy: QueueStrategy;

  constructor(strategy: QueueStrategy) {
    this.#strategy = strategy;
  }

  for(day: LocalDate, tasks: readonly Task[]): Task[] {
    return this.#strategy.order(tasks.filter((t) => t.isOpenOn(day)));
  }

  next(day: LocalDate, tasks: readonly Task[], after?: string): Task | undefined {
    const queue = this.for(day, tasks).filter((t) => t.id !== after);
    return queue[0];
  }

  /** True when every quest task of the day is done (focus shows "must done – bonus"). */
  mustDone(day: LocalDate, tasks: readonly Task[]): boolean {
    return !tasks.some((t) => t.isQuestWork() && t.isOpenOn(day));
  }
}
