import type { Task } from "../domain/Task.ts";
import { OrderKeys } from "./OrderKeys.ts";

/**
 * List order with finished work sinking to the bottom: open tasks in their
 * manual order, then completed ones in the order they were completed (the one
 * just finished ends up last).
 */
export class CompletionOrder {
  static sorted(tasks: readonly Task[]): Task[] {
    const open = OrderKeys.sorted(tasks.filter((t) => !t.isDone()));
    const done = OrderKeys.sorted(tasks.filter((t) => t.isDone())).sort(
      (a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0),
    );
    return [...open, ...done];
  }
}
