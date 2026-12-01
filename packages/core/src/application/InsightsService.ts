import { DateRange } from "../shared/DateRange.ts";
import type { Duration } from "../shared/Duration.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import { DailyGoals, type DailyGoalRow } from "../stats/DailyGoals.ts";
import { QuestOverview, type QuestCard, type QuestKpis } from "../stats/QuestOverview.ts";
import { TimeLedger, type DaySlice } from "../stats/TimeLedger.ts";
import { WeeklyReview, type WeeklyReport } from "../stats/WeeklyReview.ts";
import type { AppContext } from "./Context.ts";
import type { QuestService } from "./QuestService.ts";
import type { SettingsService } from "./SettingsService.ts";
import type { TaskService } from "./TaskService.ts";

export interface DayProgress {
  readonly questTime: Duration;
  readonly target: Duration;
  readonly percent: number;
}

export interface CalendarWeek {
  readonly week: DateRange;
  readonly days: readonly {
    readonly date: LocalDate;
    readonly slices: readonly DaySlice[];
    readonly questTime: Duration;
  }[];
  readonly questTime: Duration;
  readonly target: Duration;
}

/** Read side: progress, done-log, calendar, quest cards and the weekly review. */
export class InsightsService {
  readonly #ctx: AppContext;
  readonly #quests: QuestService;
  readonly #tasks: TaskService;
  readonly #settings: SettingsService;

  constructor(
    ctx: AppContext,
    quests: QuestService,
    tasks: TaskService,
    settings: SettingsService,
  ) {
    this.#ctx = ctx;
    this.#quests = quests;
    this.#tasks = tasks;
    this.#settings = settings;
  }

  ledger(): TimeLedger {
    return new TimeLedger(this.#ctx.repos.timeEntries.all(), this.#ctx.calendar, this.#ctx.now());
  }

  /** FR-13: quest time today against the daily target. */
  dayProgress(day: LocalDate): DayProgress {
    const questTime = this.ledger().questTimeOn(day);
    const target = this.#settings
      .current()
      .dailyTarget(this.#review().targetFor(DateRange.weekOf(day)));
    return { questTime, target, percent: questTime.percentOf(target) };
  }

  /** FR-19: the day's done-log. */
  doneLog(day: LocalDate): DaySlice[] {
    return this.ledger().slicesOn(day);
  }

  /** FR-25 … FR-27. */
  calendarWeek(anyDay: LocalDate): CalendarWeek {
    const week = DateRange.weekOf(anyDay);
    const ledger = this.ledger();
    return {
      week,
      days: week.toArray().map((date) => ({
        date,
        slices: ledger.slicesOn(date),
        questTime: ledger.questTimeOn(date),
      })),
      questTime: ledger.questTime(week),
      target: this.#review().targetFor(week),
    };
  }

  /** Daily minimums: green as soon as reached, red once the day is over without it. */
  dailyGoals(): DailyGoals {
    return new DailyGoals(
      this.ledger(),
      this.#quests.goals(),
      this.#ctx.calendar,
      this.#ctx.today(),
    );
  }

  /** Overview of the last `weeks` weeks up to today, one row per quest with minimums. */
  dailyGoalHistory(weeks: number): DailyGoalRow[] {
    const today = this.#ctx.today();
    const start = today.startOfWeek().minusDays(7 * (weeks - 1));
    return this.dailyGoals().history(this.#quests.all(), DateRange.of(start, today));
  }

  questKpis(): QuestKpis {
    return this.#overview().kpis(this.#quests.all());
  }

  questCards(quests = this.#quests.active()): QuestCard[] {
    const overview = this.#overview();
    const today = this.#ctx.today();
    return quests.map((q) => overview.card(q, today));
  }

  weeklyReport(anyDay: LocalDate): WeeklyReport {
    return this.#review().build(anyDay, this.#ctx.today());
  }

  #overview(): QuestOverview {
    return new QuestOverview(this.ledger(), this.#quests.goals());
  }

  #review(): WeeklyReview {
    return new WeeklyReview({
      ledger: this.ledger(),
      quests: this.#quests.all(),
      tasks: this.#tasks.all(),
      goals: this.#quests.goals(),
      settings: this.#settings.current(),
      calendar: this.#ctx.calendar,
    });
  }
}
