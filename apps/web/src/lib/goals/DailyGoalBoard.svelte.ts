import type { DailyGoalStatus, LocalDate } from "@aplomb/core";
import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";

/**
 * Shared, reactive access to the daily-minimum verdicts. One judge per change
 * (or per second while a timer runs) instead of one per task row.
 */
export class DailyGoalBoard {
  readonly #rt: AppRuntime;

  constructor(rt: AppRuntime) {
    this.#rt = rt;
  }

  readonly #goals = $derived.by(() => {
    const rt = this.#rt;
    return rt.live(() => rt.ws.insights.dailyGoals());
  });

  /** Verdict of one quest on one day, or null when the quest is unknown. */
  status(questId: string, date: LocalDate): DailyGoalStatus | null {
    const quest = this.#rt.read(() => this.#rt.ws.quests.get(questId));
    return quest ? this.#goals.status(quest, date) : null;
  }

  /** Quests with a minimum on that day (active order first, then finished quests). */
  on(date: LocalDate): DailyGoalStatus[] {
    const rt = this.#rt;
    const quests = rt.read(() => [...rt.ws.quests.active(), ...rt.ws.quests.completed()]);
    return this.#goals.on(quests, date);
  }
}
