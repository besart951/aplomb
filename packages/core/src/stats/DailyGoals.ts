import type { Quest } from "../domain/Quest.ts";
import type { GoalHistory } from "../domain/WeeklyTarget.ts";
import type { Calendar } from "../shared/Calendar.ts";
import { DateRange } from "../shared/DateRange.ts";
import { Duration } from "../shared/Duration.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import type { TimeLedger } from "./TimeLedger.ts";

/** How a quest did against its daily minimum. */
export const DayVerdict = {
  /** No minimum that day (or the quest did not exist / was finished). */
  None: "none",
  /** Minimum not reached yet, the day is not over. */
  Pending: "pending",
  /** Minimum reached – green as soon as it happens. */
  Met: "met",
  /** Day is over and the minimum was not reached – red. */
  Missed: "missed",
} as const;
export type DayVerdict = (typeof DayVerdict)[keyof typeof DayVerdict];

export interface DailyGoalStatus {
  readonly questId: string;
  readonly date: LocalDate;
  readonly verdict: DayVerdict;
  readonly tracked: Duration;
  readonly minimum: Duration;
}

export interface DailyGoalRow {
  readonly quest: Quest;
  readonly days: readonly DailyGoalStatus[];
  readonly met: number;
  readonly missed: number;
}

/** Judges quest days against their minimums (read model over the ledger and goal history). */
export class DailyGoals {
  readonly #ledger: TimeLedger;
  readonly #goals: GoalHistory;
  readonly #calendar: Calendar;
  readonly #today: LocalDate;

  constructor(ledger: TimeLedger, goals: GoalHistory, calendar: Calendar, today: LocalDate) {
    this.#ledger = ledger;
    this.#goals = goals;
    this.#calendar = calendar;
    this.#today = today;
  }

  status(quest: Quest, date: LocalDate): DailyGoalStatus {
    const minimum = this.#existedOn(quest, date)
      ? this.#goals.minimumsFor(quest.id, date).on(date.weekday)
      : Duration.ZERO;
    const tracked = this.#ledger.timeForQuest(quest.id, DateRange.of(date, date));
    return {
      questId: quest.id,
      date,
      minimum,
      tracked,
      verdict: this.#verdict(minimum, tracked, date),
    };
  }

  /** Quests with a minimum on `date`, in the given order. */
  on(quests: readonly Quest[], date: LocalDate): DailyGoalStatus[] {
    return quests.map((q) => this.status(q, date)).filter((s) => s.verdict !== DayVerdict.None);
  }

  /** One row per quest that had at least one minimum in the range. */
  history(quests: readonly Quest[], range: DateRange): DailyGoalRow[] {
    const dates = range.toArray();
    return quests
      .map((quest) => {
        const days = dates.map((date) => this.status(quest, date));
        return {
          quest,
          days,
          met: days.filter((d) => d.verdict === DayVerdict.Met).length,
          missed: days.filter((d) => d.verdict === DayVerdict.Missed).length,
        };
      })
      .filter((row) => row.days.some((d) => d.verdict !== DayVerdict.None));
  }

  #verdict(minimum: Duration, tracked: Duration, date: LocalDate): DayVerdict {
    if (minimum.isZero()) return DayVerdict.None;
    if (tracked.compareTo(minimum) >= 0) return DayVerdict.Met;
    return date.isBefore(this.#today) ? DayVerdict.Missed : DayVerdict.Pending;
  }

  /** Days before the quest was created or after it was completed carry no minimum. */
  #existedOn(quest: Quest, date: LocalDate): boolean {
    const created = this.#calendar.dateOf(quest.createdAt);
    const completed = quest.completedAt === null ? null : this.#calendar.dateOf(quest.completedAt);
    return !date.isBefore(created) && (completed === null || !completed.isBefore(date));
  }
}
