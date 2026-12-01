import { describe, expect, test } from "vite-plus/test";
import {
  FocusStateKind,
  LocalDate,
  ManualClock,
  RecordStore,
  HybridClock,
  Repositories,
  TimeTracker,
  SequentialIdGenerator,
} from "../src/index.ts";
import { Fixture } from "./Fixture.ts";

const MON = Fixture.MONDAY;

describe("focus timer (State pattern)", () => {
  test("idle → running → paused → running", () => {
    const f = new Fixture();
    const t = f.task("write", null);
    const timer = f.ws.tracking.focus(t);
    expect(timer.state.kind).toBe(FocusStateKind.Idle);
    timer.press();
    expect(timer.state.kind).toBe(FocusStateKind.Running);
    f.minutes(20);
    timer.press();
    expect(timer.state.kind).toBe(FocusStateKind.Paused);
    expect(timer.elapsed.minutes).toBe(20);
    f.minutes(5);
    timer.press();
    f.minutes(10);
    expect(timer.elapsed.minutes).toBe(30);
  });

  test("only one timer runs (OOS-03)", () => {
    const f = new Fixture();
    const a = f.task("a", null);
    const b = f.task("b", null);
    f.ws.tracking.focus(a).press();
    f.minutes(15);
    f.ws.tracking.focus(b).press();
    expect(f.ws.tracking.tracker.running()?.taskId).toBe(b.id);
    expect(f.ws.tracking.tracker.trackedFor(a.id).minutes).toBe(15);
  });

  test("segments under one minute are discarded (FR-19)", () => {
    const f = new Fixture();
    const a = f.task("a", null);
    const timer = f.ws.tracking.focus(a);
    timer.press();
    f.clock.advance(30_000);
    timer.press();
    expect(f.ws.tracking.entries()).toHaveLength(0);
    expect(timer.state.kind).toBe(FocusStateKind.Idle);
  });

  test("complete loads the next task with the timer not running (FR-23)", () => {
    const f = new Fixture();
    const q = f.quest();
    const a = f.task("a", q.id);
    f.task("bonus", null);
    f.ws.tracking.focus(a).press();
    f.minutes(25);
    const next = f.ws.tracking.completeAndNext(a.id, MON);
    expect(next?.title).toBe("bonus");
    expect(f.ws.tracking.tracker.running()).toBeUndefined();
    expect(f.ws.tasks.get(a.id)?.isDone()).toBe(true);
    expect(f.ws.tracking.mustDone(MON)).toBe(true);
  });

  test("offline starts on two devices: latest start wins (OOS-03 across devices)", () => {
    const clock = new ManualClock(1_000_000);
    const store = new RecordStore(new HybridClock(clock, "x"));
    const repos = new Repositories(store);
    const tracker = new TimeTracker(repos.timeEntries, clock, new SequentialIdGenerator());
    store.put("timeEntries", {
      id: "e1",
      taskId: "a",
      questId: null,
      startedAt: 0,
      endedAt: null,
      source: "timer",
      edited: false,
    });
    store.put("timeEntries", {
      id: "e2",
      taskId: "b",
      questId: null,
      startedAt: 600_000,
      endedAt: null,
      source: "timer",
      edited: false,
    });
    tracker.reconcile();
    expect(tracker.running()?.id).toBe("e2");
    expect(repos.timeEntries.get("e1")?.endedAt).toBe(600_000);
  });

  test("idle prompt after the threshold", () => {
    const f = new Fixture();
    const a = f.task("a", null);
    f.ws.tracking.focus(a).press();
    const started = f.clock.now();
    f.minutes(119);
    expect(f.ws.tracking.shouldPromptIdle(started)).toBe(false);
    f.minutes(1);
    expect(f.ws.tracking.shouldPromptIdle(started)).toBe(true);
  });

  test("manual entries count as manual share (FR-43, FR-46)", () => {
    const f = new Fixture();
    const q = f.quest();
    const a = f.task("a", q.id);
    const start = Date.UTC(2026, 10, 9, 6, 0);
    f.ws.tracking.addManual(a.id, start, start + 3_600_000);
    const report = f.ws.insights.weeklyReport(MON);
    expect(report.avoidance.manualShare).toBe(100);
    expect(report.questTime.hours).toBe(1);
  });
});

describe("stats", () => {
  test("entries over midnight are split per day", () => {
    const f = new Fixture(Date.UTC(2026, 10, 9, 23, 30));
    const a = f.task("night", null);
    f.ws.tracking.focus(a).press();
    f.minutes(60);
    f.ws.tracking.tracker.stop();
    const ledger = f.ws.insights.ledger();
    expect(ledger.slicesOn(MON)[0]?.duration.minutes).toBe(30);
    expect(ledger.slicesOn(MON.plusDays(1))[0]?.duration.minutes).toBe(30);
  });

  test("weekly review KPIs (FR-34 … FR-37)", () => {
    const f = new Fixture();
    const q = f.quest("Launch", 10);
    const work = f.task("work", q.id);
    const admin = f.task("admin", null);
    f.ws.tracking.focus(work).press();
    f.minutes(180);
    f.ws.tracking.focus(admin).press();
    f.minutes(60);
    f.ws.tracking.tracker.stop();
    const report = f.ws.insights.weeklyReport(LocalDate.parse("2026-11-12"));
    expect(report.questTime.hours).toBe(3);
    expect(report.bonusTime.hours).toBe(1);
    expect(report.target.hours).toBe(10);
    expect(Math.round(report.targetPercent)).toBe(30);
    expect(report.focusRatio).toBe(75);
    expect(report.dailyAverage.minutes).toBe(36);
    expect(report.perDay[0]?.questTime.hours).toBe(3);
    expect(report.recentWeeks).toHaveLength(8);
    expect(report.avoidance.questsBelowTarget.map((x) => x.quest.title)).toEqual(["Launch"]);
  });

  test("day progress uses weekly target ÷ workdays (FR-13)", () => {
    const f = new Fixture();
    f.quest("Launch", 20);
    expect(f.ws.insights.dayProgress(MON).target.hours).toBe(4);
  });
});
