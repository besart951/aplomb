import { ExhaustiveCheck, Locale, type Duration, type LocalDate } from "@aplomb/core";
import { deCh } from "./de-CH.ts";
import { en, type Catalog, type MessageKey } from "./en.ts";

export type Params = Readonly<Record<string, string | number>>;

/** Reactive translator (FR-03): switching the locale re-renders every label without reloading data. */
export class I18n {
  locale = $state<Locale>(Locale.En);

  get #catalog(): Catalog {
    switch (this.locale) {
      case Locale.En:
        return en;
      case Locale.DeCh:
        return deCh;
      default:
        return ExhaustiveCheck.never(this.locale);
    }
  }

  t(key: MessageKey, params?: Params): string {
    const template = this.#catalog[key];
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match));
  }

  weekdayShort(date: LocalDate): string {
    return this.t(`weekday.short.${date.weekday}`);
  }

  /** e.g. "Saturday, November 14" / "Samstag, 14. November". */
  longDate(date: LocalDate): string {
    return new Intl.DateTimeFormat(this.locale, {
      weekday: "long",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(Date.UTC(date.year, date.month - 1, date.day));
  }

  monthYear(date: LocalDate): string {
    return new Intl.DateTimeFormat(this.locale, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(Date.UTC(date.year, date.month - 1, date.day));
  }

  shortDate(date: LocalDate): string {
    return new Intl.DateTimeFormat(this.locale, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(Date.UTC(date.year, date.month - 1, date.day));
  }

  time(epochMs: number): string {
    return new Intl.DateTimeFormat(this.locale, {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(epochMs);
  }

  percent(value: number): string {
    return new Intl.NumberFormat(this.locale, {
      style: "percent",
      maximumFractionDigits: 0,
    }).format(value / 100);
  }

  /** FR-45 label: "New in pool", "1 day in pool", "12 days in pool". */
  poolAge(days: number): string {
    if (days <= 0) return this.t("task.newInPool");
    return days === 1 ? this.t("task.dayInPool") : this.t("task.daysInPool", { count: days });
  }

  hours(duration: Duration): string {
    return duration.toHoursMinutes();
  }
}
