import { Duration } from "../shared/Duration.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import { DailyMinimums } from "./DailyMinimums.ts";

/** DR-03 / FR-41: hours per week for a quest, valid from a week on. */
export interface WeeklyTargetSnapshot {
  readonly id: string;
  readonly questId: string;
  readonly minutesPerWeek: number;
  /** Monday of the first week the target applies to. */
  readonly validFrom: string;
  /** Optional minimum minutes per weekday (Mon … Sun); `minutesPerWeek` is then their sum. */
  readonly minutesByWeekday?: readonly number[];
}

/** Resolves which target was valid in a given week (goal history). */
export class GoalHistory {
  readonly #byQuest = new Map<string, WeeklyTargetSnapshot[]>();

  constructor(targets: Iterable<WeeklyTargetSnapshot>) {
    for (const target of targets) {
      const list = this.#byQuest.get(target.questId) ?? [];
      list.push(target);
      this.#byQuest.set(target.questId, list);
    }
    for (const list of this.#byQuest.values()) {
      list.sort((a, b) => (a.validFrom < b.validFrom ? -1 : 1));
    }
  }

  targetFor(questId: string, week: LocalDate): Duration {
    return Duration.ofMinutes(this.#validIn(questId, week)?.minutesPerWeek ?? 0);
  }

  /** The daily minimums valid in the week of `day`. */
  minimumsFor(questId: string, day: LocalDate): DailyMinimums {
    return DailyMinimums.ofMinutes(this.#validIn(questId, day)?.minutesByWeekday);
  }

  #validIn(questId: string, week: LocalDate): WeeklyTargetSnapshot | undefined {
    const monday = week.startOfWeek().toString();
    let valid: WeeklyTargetSnapshot | undefined;
    for (const target of this.#byQuest.get(questId) ?? []) {
      if (target.validFrom <= monday) valid = target;
    }
    return valid;
  }

  /** Sum of the quest targets valid in that week. */
  totalFor(questIds: Iterable<string>, week: LocalDate): Duration {
    let total = Duration.ZERO;
    for (const id of questIds) total = total.plus(this.targetFor(id, week));
    return total;
  }

  /** The record to upsert when a target changes from `week` on (one record per quest and week). */
  static recordId(questId: string, week: LocalDate): string {
    return `${questId}@${week.startOfWeek().toString()}`;
  }
}
