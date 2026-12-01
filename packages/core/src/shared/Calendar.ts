import { LocalDate } from "./LocalDate.ts";

/** Maps instants to calendar days in the user's time zone. */
export interface Calendar {
  dateOf(epochMs: number): LocalDate;
  /** First instant of the day. */
  startOf(date: LocalDate): number;
  /** Minutes since local midnight for an instant (for timelines). */
  minuteOfDay(epochMs: number): number;
}

/** Uses the host time zone (browser / OS). */
export class SystemCalendar implements Calendar {
  dateOf(epochMs: number): LocalDate {
    const d = new Date(epochMs);
    return LocalDate.of(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  startOf(date: LocalDate): number {
    return new Date(date.year, date.month - 1, date.day).getTime();
  }

  minuteOfDay(epochMs: number): number {
    const d = new Date(epochMs);
    return d.getHours() * 60 + d.getMinutes();
  }
}

/** UTC calendar: deterministic for tests and for the server. */
export class UtcCalendar implements Calendar {
  dateOf(epochMs: number): LocalDate {
    const d = new Date(epochMs);
    return LocalDate.of(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  startOf(date: LocalDate): number {
    return Date.UTC(date.year, date.month - 1, date.day);
  }

  minuteOfDay(epochMs: number): number {
    const d = new Date(epochMs);
    return d.getUTCHours() * 60 + d.getUTCMinutes();
  }
}
