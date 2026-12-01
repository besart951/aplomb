import { describe, expect, test } from "vite-plus/test";
import { LocalDate, Locale, RecurrenceKind, Settings } from "../src/index.ts";
import { Fixture } from "./Fixture.ts";

const MON = Fixture.MONDAY;
const TUE = MON.plusDays(1);

describe("planning", () => {
  test("finished tasks stay on the day and sink to the bottom in completion order", () => {
    const f = new Fixture();
    const a = f.task("a", null);
    const b = f.task("b", null);
    f.task("c", null);
    f.ws.tasks.complete(b.id);
    f.minutes(1);
    f.ws.tasks.complete(a.id);
    expect(f.ws.tasks.on(MON).map((t) => t.title)).toEqual(["c", "b", "a"]);
  });

  test("completing again keeps the first completion time", () => {
    const f = new Fixture();
    const a = f.task("a", null);
    f.ws.tasks.complete(a.id);
    const first = f.ws.tasks.get(a.id)?.completedAt;
    f.minutes(30);
    f.ws.tasks.complete(a.id);
    expect(f.ws.tasks.get(a.id)?.completedAt).toBe(first);
  });

  test("the pool board keeps tasks finished today, at the bottom", () => {
    const f = new Fixture();
    const done = f.task("done", null, null);
    f.task("open", null, null);
    f.ws.tasks.complete(done.id);
    expect(f.ws.tasks.poolWithFinished(MON).map((t) => t.title)).toEqual(["open", "done"]);
    expect(f.ws.tasks.poolWithFinished(TUE).map((t) => t.title)).toEqual(["open"]);
    expect(f.ws.tasks.pool().map((t) => t.title)).toEqual(["open"]);
  });

  test("top and bottom insertion order within a section (FR-16)", () => {
    const f = new Fixture();
    const q = f.quest();
    f.task("b", q.id);
    f.task("c", q.id);
    f.task("a", q.id, MON, "top");
    expect(f.ws.tasks.on(MON).map((t) => t.title)).toEqual(["a", "b", "c"]);
  });

  test("queue puts quest work before bonus (FR-23)", () => {
    const f = new Fixture();
    const q = f.quest();
    f.task("bonus", null, MON, "top");
    f.task("must", q.id);
    expect(f.ws.tracking.queue(MON).map((t) => t.title)).toEqual(["must", "bonus"]);
    expect(f.ws.tracking.mustDone(MON)).toBe(false);
  });

  test("moving to a later day counts as postponed, earlier does not", () => {
    const f = new Fixture();
    const t = f.task("write", null, TUE);
    f.ws.tasks.drop(t.id, {
      destination: { kind: "day", day: MON },
      beforeId: null,
      afterId: null,
    });
    expect(f.ws.tasks.get(t.id)?.postponeCount).toBe(0);
    f.ws.tasks.drop(t.id, {
      destination: { kind: "day", day: TUE },
      beforeId: null,
      afterId: null,
    });
    expect(f.ws.tasks.get(t.id)?.postponeCount).toBe(1);
  });

  test("drop between neighbours", () => {
    const f = new Fixture();
    const a = f.task("a", null);
    const c = f.task("c", null);
    const b = f.task("b", null, TUE);
    f.ws.tasks.drop(b.id, {
      destination: { kind: "day", day: MON },
      beforeId: a.id,
      afterId: c.id,
    });
    expect(f.ws.tasks.on(MON).map((t) => t.title)).toEqual(["a", "b", "c"]);
  });

  test("rollover moves unfinished past tasks to the pool and counts days there (FR-07, FR-45)", () => {
    const f = new Fixture();
    const open = f.task("open", null);
    const done = f.task("done", null);
    f.ws.tasks.complete(done.id);
    f.clock.set(Date.UTC(2026, 10, 10, 8, 0));
    expect(f.ws.tasks.rollOver(TUE)).toBe(1);
    const pooled = f.ws.tasks.get(open.id);
    expect(pooled?.isInPool()).toBe(true);
    expect(pooled?.postponeCount).toBe(1);
    expect(pooled?.daysInPool(TUE.plusDays(12))).toBe(12);
    expect(f.ws.tasks.get(done.id)?.placement.isOn(MON)).toBe(true);
  });

  test("reordering inside the pool keeps the pool date and is no postponement", () => {
    const f = new Fixture();
    const a = f.task("a", null, null);
    f.task("b", null, null);
    f.clock.set(Date.UTC(2026, 10, 20, 8, 0));
    f.ws.tasks.drop(a.id, { destination: { kind: "pool" }, beforeId: null, afterId: null });
    const task = f.ws.tasks.get(a.id);
    expect(task?.placement.date.toString()).toBe("2026-11-09");
    expect(task?.postponeCount).toBe(0);
  });

  test("defer in focus mode goes to the end and counts", () => {
    const f = new Fixture();
    const a = f.task("a", null);
    f.task("b", null);
    const next = f.ws.tracking.deferAndNext(a.id, MON);
    expect(next?.title).toBe("b");
    expect(f.ws.tasks.on(MON).map((t) => t.title)).toEqual(["b", "a"]);
    expect(f.ws.tasks.get(a.id)?.postponeCount).toBe(1);
  });

  test("events are logged (DR-04)", () => {
    const f = new Fixture();
    const t = f.task("a", null);
    f.ws.tasks.complete(t.id);
    const kinds = f.ws.context.repos.taskEvents.all().map((e) => e.kind);
    expect(kinds).toEqual(["created", "completed"]);
  });

  test("recurring tasks materialize once per day with deterministic ids (FR-11)", () => {
    const f = new Fixture();
    f.ws.recurring.create({
      title: "Inbox zero",
      questId: null,
      rule: { kind: RecurrenceKind.Weekdays, days: [1, 3] },
    });
    f.ws.startDay();
    f.ws.startDay();
    const titles = f.ws.tasks
      .all()
      .map((t) => `${t.placement.date.toString()} ${t.title}`)
      .sort();
    expect(titles).toEqual(["2026-11-09 Inbox zero", "2026-11-11 Inbox zero"]);
  });

  test("deleted recurring instances are not recreated", () => {
    const f = new Fixture();
    f.ws.recurring.create({ title: "Daily", questId: null, rule: { kind: RecurrenceKind.Daily } });
    f.ws.startDay();
    const today = f.ws.tasks.on(LocalDate.parse("2026-11-09"))[0];
    if (!today) throw new Error("missing");
    f.ws.tasks.remove(today.id);
    f.ws.startDay();
    expect(f.ws.tasks.on(LocalDate.parse("2026-11-09"))).toHaveLength(0);
  });
});

describe("settings", () => {
  test("legacy German locale is read as Swiss German", () => {
    const f = new Fixture();
    f.ws.store.put("settings", { ...Settings.DEFAULTS, locale: "de" as Locale });
    expect(f.ws.settings.current().locale).toBe(Locale.DeCh);
  });
});

describe("quests", () => {
  test("active quest limit (FR-28)", () => {
    const f = new Fixture();
    f.quest("a");
    f.quest("b");
    f.quest("c");
    const fourth = f.ws.quests.create({
      title: "d",
      milestone: "",
      why: "",
      icon: "",
      color: "#112233",
      weeklyHours: 1,
    });
    expect(fourth.ok).toBe(false);
    f.ws.settings.update({ maxActiveQuests: 9 });
    expect(f.ws.settings.current().maxActiveQuests).toBe(5);
  });

  test("weekly target history (DR-03)", () => {
    const f = new Fixture();
    const q = f.quest("a", 10);
    f.clock.set(Date.UTC(2026, 10, 17, 9, 0));
    f.ws.quests.edit(q.id, {
      title: "a",
      milestone: "",
      why: "",
      icon: "◆",
      color: "#e8b04b",
      weeklyHours: 6,
    });
    const goals = f.ws.quests.goals();
    expect(goals.targetFor(q.id, MON).hours).toBe(10);
    expect(goals.targetFor(q.id, LocalDate.parse("2026-11-18")).hours).toBe(6);
  });
});
