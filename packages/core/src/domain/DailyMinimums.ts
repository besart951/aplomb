import { Duration } from "../shared/Duration.ts";
import type { Weekday } from "../shared/LocalDate.ts";

/**
 * Minimum quest time per weekday (Monday first). A quest with daily minimums
 * gets its weekly goal from their sum.
 */
export class DailyMinimums {
  static readonly NONE = new DailyMinimums([0, 0, 0, 0, 0, 0, 0]);

  readonly #minutes: readonly number[];

  private constructor(minutes: readonly number[]) {
    this.#minutes = minutes;
  }

  /** Seven values, Monday … Sunday; negatives become 0, missing days 0. */
  static ofMinutes(minutes: readonly number[] | undefined): DailyMinimums {
    if (!minutes) return DailyMinimums.NONE;
    return new DailyMinimums(
      Array.from({ length: 7 }, (_, i) => Math.max(0, Math.round(minutes[i] ?? 0))),
    );
  }

  on(weekday: Weekday): Duration {
    return Duration.ofMinutes(this.#minutes[weekday - 1] ?? 0);
  }

  isSet(): boolean {
    return this.#minutes.some((m) => m > 0);
  }

  total(): Duration {
    return Duration.ofMinutes(this.#minutes.reduce((sum, m) => sum + m, 0));
  }

  equals(other: DailyMinimums): boolean {
    return this.#minutes.every((m, i) => m === other.#minutes[i]);
  }

  toMinutes(): number[] {
    return [...this.#minutes];
  }
}
