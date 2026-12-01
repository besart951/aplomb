import { LocalDate } from "./LocalDate.ts";

/** Inclusive range of calendar days. */
export class DateRange {
  readonly start: LocalDate;
  readonly end: LocalDate;

  private constructor(start: LocalDate, end: LocalDate) {
    this.start = start;
    this.end = end;
  }

  static of(start: LocalDate, end: LocalDate): DateRange {
    return start.isAfter(end) ? new DateRange(end, start) : new DateRange(start, end);
  }

  /** Monday to Sunday of the week containing `date`. */
  static weekOf(date: LocalDate): DateRange {
    const monday = date.startOfWeek();
    return new DateRange(monday, monday.plusDays(6));
  }

  static days(start: LocalDate, count: number): DateRange {
    return new DateRange(start, start.plusDays(Math.max(1, count) - 1));
  }

  get length(): number {
    return this.start.daysUntil(this.end) + 1;
  }

  contains(date: LocalDate): boolean {
    return !date.isBefore(this.start) && !date.isAfter(this.end);
  }

  shift(days: number): DateRange {
    return new DateRange(this.start.plusDays(days), this.end.plusDays(days));
  }

  toArray(): LocalDate[] {
    return Array.from({ length: this.length }, (_, i) => this.start.plusDays(i));
  }

  key(): string {
    return `${this.start.toString()}..${this.end.toString()}`;
  }
}
