import {
  ManualClock,
  SequentialIdGenerator,
  UtcCalendar,
  Workspace,
  LocalDate,
} from "../src/index.ts";

/** A workspace on a fixed UTC clock: Monday 2026-11-09 09:00. */
export class Fixture {
  static readonly MONDAY = LocalDate.of(2026, 11, 9);

  readonly clock: ManualClock;
  readonly ws: Workspace;

  constructor(start = Date.UTC(2026, 10, 9, 9, 0)) {
    this.clock = new ManualClock(start);
    this.ws = new Workspace({
      clock: this.clock,
      calendar: new UtcCalendar(),
      ids: new SequentialIdGenerator(),
      deviceId: "test",
    });
  }

  minutes(n: number): void {
    this.clock.advance(n * 60_000);
  }

  quest(title = "Launch", weeklyHours = 10) {
    const result = this.ws.quests.create({
      title,
      milestone: "",
      why: "",
      icon: "◆",
      color: "#e8b04b",
      weeklyHours,
    });
    if (!result.ok) throw new Error(result.error.kind);
    return result.value;
  }

  task(
    title: string,
    questId: string | null,
    day: LocalDate | null = Fixture.MONDAY,
    position: "top" | "bottom" = "bottom",
  ) {
    const result = this.ws.tasks.add({
      title,
      questId,
      destination: day ? { kind: "day", day } : { kind: "pool" },
      position,
    });
    if (!result.ok) throw new Error(result.error.kind);
    return result.value;
  }
}
