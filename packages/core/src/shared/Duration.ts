const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** An amount of time in milliseconds. Never negative. */
export class Duration {
  static readonly ZERO = new Duration(0);

  readonly ms: number;

  private constructor(ms: number) {
    this.ms = ms;
  }

  static ofMs(ms: number): Duration {
    return new Duration(Math.max(0, Math.round(ms)));
  }

  static ofMinutes(minutes: number): Duration {
    return Duration.ofMs(minutes * MINUTE);
  }

  static ofHours(hours: number): Duration {
    return Duration.ofMs(hours * HOUR);
  }

  static between(startMs: number, endMs: number): Duration {
    return Duration.ofMs(endMs - startMs);
  }

  static sum(durations: Iterable<Duration>): Duration {
    let total = 0;
    for (const d of durations) total += d.ms;
    return Duration.ofMs(total);
  }

  get minutes(): number {
    return this.ms / MINUTE;
  }

  get hours(): number {
    return this.ms / HOUR;
  }

  plus(other: Duration): Duration {
    return Duration.ofMs(this.ms + other.ms);
  }

  minus(other: Duration): Duration {
    return Duration.ofMs(this.ms - other.ms);
  }

  dividedBy(divisor: number): Duration {
    return divisor <= 0 ? Duration.ZERO : Duration.ofMs(this.ms / divisor);
  }

  /** Share of `whole` in percent (0 when whole is zero). */
  percentOf(whole: Duration): number {
    return whole.ms === 0 ? 0 : (this.ms / whole.ms) * 100;
  }

  isZero(): boolean {
    return this.ms === 0;
  }

  compareTo(other: Duration): number {
    return this.ms - other.ms;
  }

  /** `7h 45m`, `20m`, `0m`. */
  toHoursMinutes(): string {
    const totalMinutes = Math.floor(this.ms / MINUTE);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return h === 0 ? `${m}m` : `${h}h ${m}m`;
  }

  /** Stopwatch format: `MM:SS` below one hour, `H:MM:SS` above. */
  toStopwatch(): string {
    const totalSeconds = Math.floor(this.ms / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return h === 0 ? `${mm}:${ss}` : `${h}:${mm}:${ss}`;
  }
}
