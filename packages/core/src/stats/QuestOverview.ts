import type { Quest } from "../domain/Quest.ts";
import type { GoalHistory } from "../domain/WeeklyTarget.ts";
import { DateRange } from "../shared/DateRange.ts";
import type { Duration } from "../shared/Duration.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import type { TimeLedger } from "./TimeLedger.ts";

export interface QuestCard {
  readonly quest: Quest;
  readonly thisWeek: Duration;
  readonly target: Duration;
  readonly total: Duration;
  /** Quest hours of the last weeks, oldest first (FR-32 sparkline). */
  readonly trend: readonly number[];
}

export interface QuestKpis {
  readonly allTimeQuestTime: Duration;
  readonly inProgress: number;
  readonly completed: number;
}

/** Read model of the quests page (FR-31, FR-32). */
export class QuestOverview {
  static readonly TREND_WEEKS = 8;

  readonly #ledger: TimeLedger;
  readonly #goals: GoalHistory;

  constructor(ledger: TimeLedger, goals: GoalHistory) {
    this.#ledger = ledger;
    this.#goals = goals;
  }

  kpis(quests: readonly Quest[]): QuestKpis {
    return {
      allTimeQuestTime: this.#ledger.allQuestTime(),
      inProgress: quests.filter((q) => q.isActive()).length,
      completed: quests.filter((q) => !q.isActive()).length,
    };
  }

  card(quest: Quest, today: LocalDate): QuestCard {
    const week = DateRange.weekOf(today);
    return {
      quest,
      thisWeek: this.#ledger.timeForQuest(quest.id, week),
      target: this.#goals.targetFor(quest.id, today),
      total: this.#ledger.timeForQuest(quest.id),
      trend: Array.from(
        { length: QuestOverview.TREND_WEEKS },
        (_, i) =>
          this.#ledger.timeForQuest(quest.id, week.shift(-7 * (QuestOverview.TREND_WEEKS - 1 - i)))
            .hours,
      ),
    };
  }
}
