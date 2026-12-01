import { describe, expect, test } from "vite-plus/test";
import {
  DateRange,
  Duration,
  HybridClock,
  HybridTimestamp,
  LocalDate,
  ManualClock,
  UtcCalendar,
} from "../src/index.ts";

describe("LocalDate", () => {
  test("weekday and start of week (ISO, Monday first)", () => {
    const sat = LocalDate.parse("2026-11-14");
    expect(sat.weekday).toBe(6);
    expect(sat.startOfWeek().toString()).toBe("2026-11-09");
    expect(LocalDate.parse("2026-11-15").startOfWeek().toString()).toBe("2026-11-09");
  });

  test("arithmetic across month and year", () => {
    expect(LocalDate.parse("2026-12-31").plusDays(1).toString()).toBe("2027-01-01");
    expect(LocalDate.parse("2026-11-01").daysUntil(LocalDate.parse("2026-11-15"))).toBe(14);
  });

  test("week range", () => {
    const week = DateRange.weekOf(LocalDate.parse("2026-11-12"));
    expect(week.key()).toBe("2026-11-09..2026-11-15");
    expect(week.toArray()).toHaveLength(7);
  });
});

describe("Calendar", () => {
  test("wall-clock instants", () => {
    const utc = new UtcCalendar();
    const at = utc.instantAt(LocalDate.parse("2026-03-29"), 9 * 60 + 30);
    expect(utc.minuteOfDay(at)).toBe(570);
    expect(utc.dateOf(at).toString()).toBe("2026-03-29");
  });
});

describe("Duration", () => {
  test("formats", () => {
    expect(Duration.ofMinutes(465).toHoursMinutes()).toBe("7h 45m");
    expect(Duration.ofMinutes(20).toHoursMinutes()).toBe("20m");
    expect(Duration.ofMs(2_094_000).toStopwatch()).toBe("34:54");
    expect(Duration.ofMs(3_723_000).toStopwatch()).toBe("1:02:03");
  });

  test("never negative", () => {
    expect(Duration.between(10, 5).ms).toBe(0);
  });
});

describe("HybridClock", () => {
  test("monotonic within the same millisecond", () => {
    const hlc = new HybridClock(new ManualClock(1000), "a");
    const first = hlc.tick();
    const second = hlc.tick();
    expect(second.compareTo(first)).toBeGreaterThan(0);
  });

  test("observing a remote timestamp from the future keeps order", () => {
    const hlc = new HybridClock(new ManualClock(1000), "a");
    const remote = HybridTimestamp.of(5000, 3, "b");
    hlc.observe(remote);
    expect(hlc.tick().compareTo(remote)).toBeGreaterThan(0);
  });

  test("string form round-trips", () => {
    const ts = HybridTimestamp.of(123, 4, "node:x");
    expect(HybridTimestamp.parse(ts.toString()).toString()).toBe(ts.toString());
  });
});
