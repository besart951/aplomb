import type { Quest } from "../domain/Quest.ts";
import type { Settings } from "../domain/Settings.ts";
import type { Task } from "../domain/Task.ts";
import type { GoalHistory } from "../domain/WeeklyTarget.ts";
import type { Calendar } from "../shared/Calendar.ts";
import { DateRange } from "../shared/DateRange.ts";
import { Duration } from "../shared/Duration.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import type { TimeLedger } from "./TimeLedger.ts";

export interface DayTotal {
  readonly date: LocalDate;
  readonly questTime: Duration;
}

export interface QuestTotal {
  readonly quest: Quest;
  readonly time: Duration;
  readonly target: Duration;
}

export interface WeekTotal {
  readonly week: DateRange;
  readonly questTime: Duration;
  readonly target: Duration;
}

export interface PoolAge {
  readonly task: Task;
  readonly days: number;
}

/** FR-46: what did not happen. */
export interface AvoidanceReport {
  readonly mostPostponed: readonly Task[];
  readonly oldestInPool: readonly PoolAge[];
  readonly questsBelowTarget: readonly QuestTotal[];
  readonly manualShare: number;
}

export interface WeeklyReport {
  readonly week: DateRange;
  readonly questTime: Duration;
  readonly bonusTime: Duration;
  readonly target: Duration;
  readonly targetPercent: number;
  readonly dailyAverage: Duration;
  readonly focusRatio: number;
  readonly perDay: readonly DayTotal[];
  readonly perQuest: readonly QuestTotal[];
  readonly recentWeeks: readonly WeekTotal[];
  readonly fiveWeekAverage: Duration;
  readonly avoidance: AvoidanceReport;
}

export interface ReviewInputs {
  readonly ledger: TimeLedger;
  readonly quests: readonly Quest[];
  readonly tasks: readonly Task[];
  readonly goals: GoalHistory;
  readonly settings: Settings;
  readonly calendar: Calendar;
}

/** Builds the input-oriented weekly review (FR-33 … FR-37, FR-46). */
export class WeeklyReview {
  static readonly RECENT_WEEKS = 8;
  static readonly AVERAGE_WEEKS = 5;
  static readonly LIST_SIZE = 5;

  readonly #in: ReviewInputs;

  constructor(inputs: ReviewInputs) {
    this.#in = inputs;
  }

  build(anyDayOfWeek: LocalDate, today: LocalDate): WeeklyReport {
    const week = DateRange.weekOf(anyDayOfWeek);
    const questTime = this.#in.ledger.questTime(week);
    const bonusTime = this.#in.ledger.bonusTime(week);
    const target = this.targetFor(week);
    const recentWeeks = this.#recentWeeks(week);
    const perQuest = this.#perQuest(week);
    return {
      week,
      questTime,
      bonusTime,
      target,
      targetPercent: questTime.percentOf(target),
      dailyAverage: questTime.dividedBy(this.#in.settings.workdays.length),
      focusRatio: questTime.percentOf(questTime.plus(bonusTime)),
      perDay: week
        .toArray()
        .map((date) => ({ date, questTime: this.#in.ledger.questTimeOn(date) })),
      perQuest,
      recentWeeks,
      fiveWeekAverage: Duration.sum(
        recentWeeks.slice(-WeeklyReview.AVERAGE_WEEKS).map((w) => w.questTime),
      ).dividedBy(Math.min(WeeklyReview.AVERAGE_WEEKS, recentWeeks.length)),
      avoidance: this.#avoidance(week, perQuest, today),
    };
  }

  /** Sum of quest targets for quests that were active during the week. */
  targetFor(week: DateRange): Duration {
    const weekStart = this.#in.calendar.startOf(week.start);
    const weekEnd = this.#in.calendar.startOf(week.end.plusDays(1));
    const ids = this.#in.quests
      .filter(
        (q) => q.createdAt < weekEnd && (q.completedAt === null || q.completedAt >= weekStart),
      )
      .map((q) => q.id);
    return this.#in.goals.totalFor(ids, week.start);
  }

  #perQuest(week: DateRange): QuestTotal[] {
    return this.#in.quests
      .map((quest) => ({
        quest,
        time: this.#in.ledger.timeForQuest(quest.id, week),
        target: this.#in.goals.targetFor(quest.id, week.start),
      }))
      .filter((q) => !q.time.isZero() || (q.quest.isActive() && !q.target.isZero()))
      .sort((a, b) => b.time.compareTo(a.time));
  }

  #recentWeeks(week: DateRange): WeekTotal[] {
    return Array.from({ length: WeeklyReview.RECENT_WEEKS }, (_, i) => {
      const w = week.shift(-7 * (WeeklyReview.RECENT_WEEKS - 1 - i));
      return { week: w, questTime: this.#in.ledger.questTime(w), target: this.targetFor(w) };
    });
  }

  #avoidance(week: DateRange, perQuest: readonly QuestTotal[], today: LocalDate): AvoidanceReport {
    const open = this.#in.tasks.filter((t) => !t.isDone());
    const total = this.#in.ledger.totalTime(week);
    return {
      mostPostponed: open
        .filter((t) => t.postponeCount > 0)
        .sort((a, b) => b.postponeCount - a.postponeCount)
        .slice(0, WeeklyReview.LIST_SIZE),
      oldestInPool: open
        .filter((t) => t.isInPool())
        .map((task) => ({ task, days: task.daysInPool(today) }))
        .sort((a, b) => b.days - a.days)
        .slice(0, WeeklyReview.LIST_SIZE),
      questsBelowTarget: perQuest.filter(
        (q) => q.quest.isActive() && q.time.compareTo(q.target) < 0,
      ),
      manualShare: this.#in.ledger.manualTime(week).percentOf(total),
    };
  }
}
