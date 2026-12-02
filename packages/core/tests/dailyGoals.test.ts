import { describe, expect, test } from "vite-plus/test";
import { DailyMinimums, DateRange, DayVerdict } from "../src/index.ts";
import { Fixture } from "./Fixture.ts";

const MON = Fixture.MONDAY;
const TUE = MON.plusDays(1);
const WED = MON.plusDays(2);

function questWithMinimums(f: Fixture, minutes: number[]) {
  const result = f.ws.quests.create({
    title: "Launch",
    milestone: "",
    why: "",
    icon: "◆",
    color: "#e8b04b",
    weeklyHours: 0,
    dailyMinutes: minutes,
  });
  if (!result.ok) throw new Error(result.error.kind);
  return result.value;
}

describe("daily minimums", () => {
  test("value object: per weekday, total, normalised input", () => {
    const m = DailyMinimums.ofMinutes([60, -5, 30.4]);
    expect(m.on(1).minutes).toBe(60);
    expect(m.on(2).minutes).toBe(0);
    expect(m.on(7).minutes).toBe(0);
    expect(m.total().minutes).toBe(90);
    expect(DailyMinimums.NONE.isSet()).toBe(false);
  });

  test("the weekly goal is the sum of the daily minimums", () => {
    const f = new Fixture();
    const q = questWithMinimums(f, [60, 60, 0, 0, 0, 0, 0]);
    expect(f.ws.quests.goals().targetFor(q.id, MON).minutes).toBe(120);
    expect(f.ws.quests.goals().minimumsFor(q.id, TUE).on(2).minutes).toBe(60);
  });

  test("pending until reached, green as soon as reached, red once the day is over", () => {
    const f = new Fixture();
    const q = questWithMinimums(f, [60, 60, 0, 0, 0, 0, 0]);
    const t = f.task("write", q.id);
    const timer = f.ws.tracking.focus(t);
    timer.press();
    f.minutes(30);
    expect(f.ws.insights.dailyGoals().status(q, MON).verdict).toBe(DayVerdict.Pending);
    f.minutes(30);
    expect(f.ws.insights.dailyGoals().status(q, MON).verdict).toBe(DayVerdict.Met);
    timer.press();
    f.minutes(2 * 24 * 60); // Wednesday morning, nothing tracked on Tuesday
    const goals = f.ws.insights.dailyGoals();
    expect(goals.status(q, TUE).verdict).toBe(DayVerdict.Missed);
    expect(goals.status(q, WED).verdict).toBe(DayVerdict.None);
    const [row] = goals.history([q], DateRange.of(MON, WED));
    expect(row?.met).toBe(1);
    expect(row?.missed).toBe(1);
  });

  test("days before the quest existed carry no minimum", () => {
    const f = new Fixture();
    const q = questWithMinimums(f, [60, 60, 60, 60, 60, 60, 60]);
    expect(f.ws.insights.dailyGoals().status(q, MON.minusDays(1)).verdict).toBe(DayVerdict.None);
  });

  test("changing only the daily minimums records a new goal", () => {
    const f = new Fixture();
    const q = questWithMinimums(f, [60, 0, 0, 0, 0, 0, 0]);
    f.ws.quests.edit(q.id, {
      title: q.title,
      milestone: "",
      why: "",
      icon: "◆",
      color: "#e8b04b",
      weeklyHours: 1,
      dailyMinutes: [0, 60, 0, 0, 0, 0, 0],
    });
    expect(f.ws.quests.goals().minimumsFor(q.id, MON).on(2).minutes).toBe(60);
  });
});
