const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * A calendar day without time or zone (`2026-11-14`). Arithmetic runs on UTC
 * internally so it is independent of the host time zone.
 */
export class LocalDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;

  private constructor(year: number, month: number, day: number) {
    this.year = year;
    this.month = month;
    this.day = day;
  }

  static of(year: number, month: number, day: number): LocalDate {
    const d = new Date(Date.UTC(year, month - 1, day));
    return new LocalDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  static parse(iso: string): LocalDate {
    const match = ISO.exec(iso);
    if (!match) throw new Error(`Invalid LocalDate: ${iso}`);
    return LocalDate.of(Number(match[1]), Number(match[2]), Number(match[3]));
  }

  static tryParse(iso: string): LocalDate | null {
    return ISO.test(iso) ? LocalDate.parse(iso) : null;
  }

  private get utcMs(): number {
    return Date.UTC(this.year, this.month - 1, this.day);
  }

  get weekday(): Weekday {
    const js = new Date(this.utcMs).getUTCDay();
    return (js === 0 ? 7 : js) as Weekday;
  }

  plusDays(days: number): LocalDate {
    const d = new Date(this.utcMs + days * DAY_MS);
    return new LocalDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  minusDays(days: number): LocalDate {
    return this.plusDays(-days);
  }

  /** Whole days from this date to `other` (negative when other is earlier). */
  daysUntil(other: LocalDate): number {
    return Math.round((other.utcMs - this.utcMs) / DAY_MS);
  }

  /** Monday of this date's ISO week. */
  startOfWeek(): LocalDate {
    return this.minusDays(this.weekday - 1);
  }

  compareTo(other: LocalDate): number {
    return this.utcMs - other.utcMs;
  }

  equals(other: LocalDate): boolean {
    return this.compareTo(other) === 0;
  }

  isBefore(other: LocalDate): boolean {
    return this.compareTo(other) < 0;
  }

  isAfter(other: LocalDate): boolean {
    return this.compareTo(other) > 0;
  }

  toString(): string {
    const mm = String(this.month).padStart(2, "0");
    const dd = String(this.day).padStart(2, "0");
    return `${this.year}-${mm}-${dd}`;
  }

  toJSON(): string {
    return this.toString();
  }
}
