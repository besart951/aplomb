import { Duration } from "../shared/Duration.ts";
import type { Weekday } from "../shared/LocalDate.ts";

/** BCP 47 tags; German is the Swiss variant (ss instead of ß, Swiss number and date formats). */
export const Locale = {
  En: "en",
  DeCh: "de-CH",
} as const;
export type Locale = (typeof Locale)[keyof typeof Locale];

export class Locales {
  static readonly ALL: readonly Locale[] = [Locale.En, Locale.DeCh];

  /** Accepts stored values from older versions ("de") and unknown tags. */
  static normalize(value: string | undefined): Locale {
    if (value === Locale.DeCh || value === "de") return Locale.DeCh;
    return Locale.En;
  }
}

export interface SettingsSnapshot {
  readonly id: "settings";
  readonly locale: Locale;
  readonly workdays: readonly Weekday[];
  readonly dayStartHour: number;
  readonly dayEndHour: number;
  readonly maxActiveQuests: number;
  readonly idlePromptMinutes: number;
  /** FR-13: null = derived from the weekly target. */
  readonly dailyTargetMinutes: number | null;
}

export class Settings {
  static readonly ID = "settings";
  static readonly MAX_ACTIVE_QUESTS_LIMIT = 5;

  static readonly DEFAULTS: SettingsSnapshot = {
    id: "settings",
    locale: Locale.En,
    workdays: [1, 2, 3, 4, 5],
    dayStartHour: 7,
    dayEndHour: 22,
    maxActiveQuests: 3,
    idlePromptMinutes: 120,
    dailyTargetMinutes: null,
  };

  readonly #s: SettingsSnapshot;

  private constructor(snapshot: SettingsSnapshot) {
    this.#s = snapshot;
  }

  static fromSnapshot(snapshot: SettingsSnapshot | undefined): Settings {
    const merged = { ...Settings.DEFAULTS, ...snapshot };
    return new Settings({ ...merged, locale: Locales.normalize(merged.locale) });
  }

  get locale(): Locale {
    return this.#s.locale;
  }
  get workdays(): readonly Weekday[] {
    return this.#s.workdays;
  }
  get dayStartHour(): number {
    return this.#s.dayStartHour;
  }
  get dayEndHour(): number {
    return this.#s.dayEndHour;
  }
  get maxActiveQuests(): number {
    return this.#s.maxActiveQuests;
  }
  get idlePrompt(): Duration {
    return Duration.ofMinutes(this.#s.idlePromptMinutes);
  }

  isWorkday(weekday: Weekday): boolean {
    return this.#s.workdays.includes(weekday);
  }

  /** FR-13: daily target = weekly target ÷ workdays, unless overridden. */
  dailyTarget(weeklyTarget: Duration): Duration {
    if (this.#s.dailyTargetMinutes !== null) return Duration.ofMinutes(this.#s.dailyTargetMinutes);
    return weeklyTarget.dividedBy(this.#s.workdays.length);
  }

  with(changes: Partial<Omit<SettingsSnapshot, "id">>): Settings {
    const merged: SettingsSnapshot = { ...this.#s, ...changes };
    return new Settings({
      ...merged,
      maxActiveQuests: Math.min(
        Settings.MAX_ACTIVE_QUESTS_LIMIT,
        Math.max(1, Math.round(merged.maxActiveQuests)),
      ),
    });
  }

  toSnapshot(): SettingsSnapshot {
    return this.#s;
  }
}
