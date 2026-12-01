import { Duration } from "../shared/Duration.ts";
import type { LocalDate } from "../shared/LocalDate.ts";

/** DR-03 / FR-41: hours per week for a quest, valid from a week on. */
export interface WeeklyTargetSnapshot {
  readonly id: string;
  readonly questId: string;
  readonly minutesPerWeek: number;
  /** Monday of the first week the target applies to. */
  readonly validFrom: string;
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
    const monday = week.startOfWeek().toString();
    let minutes = 0;
    for (const target of this.#byQuest.get(questId) ?? []) {
      if (target.validFrom <= monday) minutes = target.minutesPerWeek;
    }
    return Duration.ofMinutes(minutes);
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
