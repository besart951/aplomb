import { ExhaustiveCheck } from "../shared/ExhaustiveCheck.ts";
import type { LocalDate, Weekday } from "../shared/LocalDate.ts";

export const RecurrenceKind = {
  Daily: "daily",
  Weekdays: "weekdays",
  Monthly: "monthly",
} as const;
export type RecurrenceKind = (typeof RecurrenceKind)[keyof typeof RecurrenceKind];

export type RecurrenceRule =
  | { readonly kind: typeof RecurrenceKind.Daily }
  | { readonly kind: typeof RecurrenceKind.Weekdays; readonly days: readonly Weekday[] }
  | { readonly kind: typeof RecurrenceKind.Monthly; readonly dayOfMonth: number };

export interface RecurringTaskSnapshot {
  readonly id: string;
  readonly title: string;
  readonly questId: string | null;
  readonly rule: RecurrenceRule;
  readonly startsOn: string;
  readonly active: boolean;
}

/** FR-11: a template that produces one task per matching day. */
export class RecurringTask {
  readonly #s: RecurringTaskSnapshot;

  private constructor(snapshot: RecurringTaskSnapshot) {
    this.#s = snapshot;
  }

  static fromSnapshot(snapshot: RecurringTaskSnapshot): RecurringTask {
    return new RecurringTask(snapshot);
  }

  get id(): string {
    return this.#s.id;
  }
  get title(): string {
    return this.#s.title;
  }
  get questId(): string | null {
    return this.#s.questId;
  }
  get rule(): RecurrenceRule {
    return this.#s.rule;
  }
  get active(): boolean {
    return this.#s.active;
  }

  /** Deterministic id of the instance for a day, so every device creates the same task. */
  instanceId(day: LocalDate): string {
    return `${this.#s.id}@${day.toString()}`;
  }

  occursOn(day: LocalDate): boolean {
    if (!this.#s.active || day.toString() < this.#s.startsOn) return false;
    const rule = this.#s.rule;
    switch (rule.kind) {
      case RecurrenceKind.Daily:
        return true;
      case RecurrenceKind.Weekdays:
        return rule.days.includes(day.weekday);
      case RecurrenceKind.Monthly:
        return day.day === rule.dayOfMonth;
      default:
        return ExhaustiveCheck.never(rule);
    }
  }

  toSnapshot(): RecurringTaskSnapshot {
    return this.#s;
  }
}
