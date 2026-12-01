import { describe, expect, test } from "vite-plus/test";
import { UndoLabel } from "../src/index.ts";
import { Fixture } from "./Fixture.ts";

describe("UndoHistory (Command pattern)", () => {
  test("undo a delete restores the task", () => {
    const f = new Fixture();
    const t = f.task("Write", null);
    f.ws.undo.record(UndoLabel.TaskDeleted, t.title, () => f.ws.tasks.remove(t.id));
    expect(f.ws.tasks.get(t.id)).toBeUndefined();
    f.ws.undo.undo();
    expect(f.ws.tasks.get(t.id)?.title).toBe("Write");
  });

  test("undo a completion reopens and removes the logged event", () => {
    const f = new Fixture();
    const t = f.task("Write", null);
    f.ws.undo.record(UndoLabel.TaskCompleted, t.title, () => f.ws.tasks.complete(t.id));
    expect(f.ws.tasks.get(t.id)?.isDone()).toBe(true);
    f.ws.undo.undo();
    expect(f.ws.tasks.get(t.id)?.isDone()).toBe(false);
    expect(f.ws.context.repos.taskEvents.all().map((e) => e.kind)).toEqual(["created"]);
  });

  test("undo a move restores day, order and postpone counter", () => {
    const f = new Fixture();
    const t = f.task("Write", null);
    f.ws.undo.record(UndoLabel.TaskMoved, t.title, () =>
      f.ws.tasks.drop(t.id, { destination: { kind: "pool" }, beforeId: null, afterId: null }),
    );
    expect(f.ws.tasks.get(t.id)?.postponeCount).toBe(1);
    f.ws.undo.undo();
    const back = f.ws.tasks.get(t.id);
    expect(back?.placement.isOn(Fixture.MONDAY)).toBe(true);
    expect(back?.postponeCount).toBe(0);
  });

  test("only the latest entry can be undone by id", () => {
    const f = new Fixture();
    const a = f.task("a", null);
    const b = f.task("b", null);
    f.ws.undo.record(UndoLabel.TaskDeleted, "a", () => f.ws.tasks.remove(a.id));
    const first = f.ws.undo.latest?.id;
    f.ws.undo.record(UndoLabel.TaskDeleted, "b", () => f.ws.tasks.remove(b.id));
    expect(f.ws.undo.undo(first)).toBeUndefined();
    expect(f.ws.undo.undo()?.subject).toBe("b");
  });
});
