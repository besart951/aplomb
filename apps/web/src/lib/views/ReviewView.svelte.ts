import { LocalDate } from "@aplomb/core";
import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";

/** View model of the weekly review (FR-33 … FR-37, FR-46). */
export class ReviewView {
  /** Weeks shown in the daily-minimum overview. */
  static readonly HISTORY_WEEKS = 8;

  anchor = $state<LocalDate>(LocalDate.parse("2000-01-01"));
  readonly #rt: AppRuntime;

  constructor(rt: AppRuntime) {
    this.#rt = rt;
    this.anchor = rt.today;
  }

  readonly report = $derived.by(() => {
    const rt = this.#rt;
    return rt.live(() => rt.ws.insights.weeklyReport(this.anchor));
  });

  readonly dailyHistory = $derived.by(() => {
    const rt = this.#rt;
    return rt.live(() => rt.ws.insights.dailyGoalHistory(ReviewView.HISTORY_WEEKS));
  });

  thisWeek(): void {
    this.anchor = this.#rt.today;
  }

  shift(weeks: number): void {
    this.anchor = this.anchor.plusDays(7 * weeks);
  }
}
