import type { TimeEntry } from "../domain/TimeEntry.ts";
import type { Calendar } from "../shared/Calendar.ts";
import type { DateRange } from "../shared/DateRange.ts";
import { Duration } from "../shared/Duration.ts";
import type { LocalDate } from "../shared/LocalDate.ts";

/** A part of a time entry that falls on one calendar day (entries over midnight are split). */
export interface DaySlice {
  readonly entry: TimeEntry;
  readonly date: LocalDate;
  readonly startMs: number;
  readonly endMs: number;
  readonly duration: Duration;
  readonly questId: string | null;
}

/** Read model over all time entries: totals by day, quest and section. */
export class TimeLedger {
  readonly #slices: DaySlice[];

  constructor(entries: readonly TimeEntry[], calendar: Calendar, now: number) {
    this.#slices = entries.flatMap((entry) => TimeLedger.#split(entry, calendar, now));
  }

  static #split(entry: TimeEntry, calendar: Calendar, now: number): DaySlice[] {
    const slices: DaySlice[] = [];
    const end = entry.endOr(now);
    let cursor = entry.startedAt;
    while (cursor < end) {
      const date = calendar.dateOf(cursor);
      const dayEnd = calendar.startOf(date.plusDays(1));
      const sliceEnd = Math.min(end, dayEnd);
      slices.push({
        entry,
        date,
        startMs: cursor,
        endMs: sliceEnd,
        duration: Duration.between(cursor, sliceEnd),
        questId: entry.questId,
      });
      cursor = sliceEnd;
    }
    return slices;
  }

  slicesOn(date: LocalDate): DaySlice[] {
    return this.#slices.filter((s) => s.date.equals(date)).sort((a, b) => a.startMs - b.startMs);
  }

  slicesIn(range: DateRange): DaySlice[] {
    return this.#slices.filter((s) => range.contains(s.date));
  }

  questTime(range: DateRange): Duration {
    return Duration.sum(
      this.slicesIn(range)
        .filter((s) => s.questId !== null)
        .map((s) => s.duration),
    );
  }

  bonusTime(range: DateRange): Duration {
    return Duration.sum(
      this.slicesIn(range)
        .filter((s) => s.questId === null)
        .map((s) => s.duration),
    );
  }

  totalTime(range: DateRange): Duration {
    return Duration.sum(this.slicesIn(range).map((s) => s.duration));
  }

  manualTime(range: DateRange): Duration {
    return Duration.sum(
      this.slicesIn(range)
        .filter((s) => s.entry.isManual())
        .map((s) => s.duration),
    );
  }

  questTimeOn(date: LocalDate): Duration {
    return Duration.sum(
      this.slicesOn(date)
        .filter((s) => s.questId !== null)
        .map((s) => s.duration),
    );
  }

  timeForQuest(questId: string, range?: DateRange): Duration {
    const slices = range ? this.slicesIn(range) : this.#slices;
    return Duration.sum(slices.filter((s) => s.questId === questId).map((s) => s.duration));
  }

  allQuestTime(): Duration {
    return Duration.sum(this.#slices.filter((s) => s.questId !== null).map((s) => s.duration));
  }
}
