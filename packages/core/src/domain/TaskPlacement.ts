import { ExhaustiveCheck } from "../shared/ExhaustiveCheck.ts";
import { LocalDate } from "../shared/LocalDate.ts";

export const PlacementKind = {
  Pool: "pool",
  Day: "day",
} as const;
export type PlacementKind = (typeof PlacementKind)[keyof typeof PlacementKind];

export type TaskPlacementSnapshot =
  | { readonly kind: typeof PlacementKind.Pool; readonly since: string }
  | { readonly kind: typeof PlacementKind.Day; readonly day: string };

/** Where a task lives: in the pool (since a date) or on a calendar day. Never on a time slot (OOS-01). */
export class TaskPlacement {
  readonly kind: PlacementKind;
  readonly date: LocalDate;

  private constructor(kind: PlacementKind, date: LocalDate) {
    this.kind = kind;
    this.date = date;
  }

  static pool(since: LocalDate): TaskPlacement {
    return new TaskPlacement(PlacementKind.Pool, since);
  }

  static day(day: LocalDate): TaskPlacement {
    return new TaskPlacement(PlacementKind.Day, day);
  }

  static fromSnapshot(s: TaskPlacementSnapshot): TaskPlacement {
    switch (s.kind) {
      case PlacementKind.Pool:
        return TaskPlacement.pool(LocalDate.parse(s.since));
      case PlacementKind.Day:
        return TaskPlacement.day(LocalDate.parse(s.day));
      default:
        return ExhaustiveCheck.never(s);
    }
  }

  isPool(): boolean {
    return this.kind === PlacementKind.Pool;
  }

  isOn(day: LocalDate): boolean {
    return this.kind === PlacementKind.Day && this.date.equals(day);
  }

  toSnapshot(): TaskPlacementSnapshot {
    switch (this.kind) {
      case PlacementKind.Pool:
        return { kind: PlacementKind.Pool, since: this.date.toString() };
      case PlacementKind.Day:
        return { kind: PlacementKind.Day, day: this.date.toString() };
      default:
        return ExhaustiveCheck.never(this.kind);
    }
  }
}
