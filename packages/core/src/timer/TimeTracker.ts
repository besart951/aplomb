import type { Task } from "../domain/Task.ts";
import { TimeEntry } from "../domain/TimeEntry.ts";
import type { Clock } from "../shared/Clock.ts";
import { Duration } from "../shared/Duration.ts";
import type { IdGenerator } from "../shared/IdGenerator.ts";
import type { EntityRepository } from "../store/EntityRepository.ts";

/**
 * Owns the single running timer (OOS-03). Starting a timer always stops the
 * previous one; after a sync, {@link reconcile} resolves timers that two
 * devices started offline.
 */
export class TimeTracker {
  readonly #entries: EntityRepository<"timeEntries", TimeEntry>;
  readonly #clock: Clock;
  readonly #ids: IdGenerator;

  constructor(entries: EntityRepository<"timeEntries", TimeEntry>, clock: Clock, ids: IdGenerator) {
    this.#entries = entries;
    this.#clock = clock;
    this.#ids = ids;
  }

  running(): TimeEntry | undefined {
    return this.#runningEntries().at(-1);
  }

  isRunningFor(taskId: string): boolean {
    return this.running()?.taskId === taskId;
  }

  start(task: Task): TimeEntry {
    const current = this.running();
    if (current?.taskId === task.id) return current;
    this.stop();
    const entry = TimeEntry.start(this.#ids.next(), task.id, task.questId, this.#clock.now());
    this.#entries.save(entry);
    return entry;
  }

  /** Stops the running timer. Segments under one minute are discarded (FR-19). */
  stop(at: number = this.#clock.now()): TimeEntry | undefined {
    const entry = this.running();
    if (!entry) return undefined;
    entry.stop(at);
    if (entry.isTooShort(at)) {
      this.#entries.remove(entry.id);
      return undefined;
    }
    this.#entries.save(entry);
    return entry;
  }

  /** Idle prompt answer "I stopped at …": ends the running entry at the last activity. */
  trimRunningTo(at: number): void {
    this.stop(at);
  }

  /** Several running entries (offline starts on two devices): the latest start wins. */
  reconcile(): void {
    const running = this.#runningEntries();
    const winner = running.at(-1);
    if (!winner) return;
    for (const loser of running.slice(0, -1)) {
      loser.stop(winner.startedAt);
      if (loser.isTooShort(winner.startedAt)) this.#entries.remove(loser.id);
      else this.#entries.save(loser);
    }
  }

  trackedFor(taskId: string): Duration {
    const now = this.#clock.now();
    return Duration.sum(this.entriesFor(taskId).map((e) => e.duration(now)));
  }

  entriesFor(taskId: string): TimeEntry[] {
    return this.#entries.all().filter((e) => e.taskId === taskId);
  }

  #runningEntries(): TimeEntry[] {
    return this.#entries
      .all()
      .filter((e) => e.isRunning())
      .sort((a, b) => a.startedAt - b.startedAt);
  }
}
