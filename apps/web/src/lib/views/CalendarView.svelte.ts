import { LocalDate } from "@aplomb/core";
import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";

/** View model of the weekly done-log (FR-25 … FR-27). */
export class CalendarView {
  anchor = $state<LocalDate>(LocalDate.parse("2000-01-01"));
  readonly #rt: AppRuntime;

  constructor(rt: AppRuntime) {
    this.#rt = rt;
    this.anchor = rt.today;
  }

  readonly week = $derived.by(() => {
    const rt = this.#rt;
    return rt.live(() => rt.ws.insights.calendarWeek(this.anchor));
  });

  readonly settings = $derived.by(() => {
    const rt = this.#rt;
    return rt.read(() => rt.ws.settings.current());
  });

  thisWeek(): void {
    this.anchor = this.#rt.today;
  }

  shift(weeks: number): void {
    this.anchor = this.anchor.plusDays(7 * weeks);
  }
}
