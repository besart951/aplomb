import { describe, expect, test } from "vite-plus/test";
import { ManualClock, SequentialIdGenerator, UtcCalendar } from "@aplomb/core";
import {
  ClientApp,
  MemoryPersistence,
  MemoryStorage,
  SyncStatus,
  type Scheduler,
} from "../src/index.ts";
import { FakeServer } from "./FakeServer.ts";

/** Never fires on its own; tests call syncNow explicitly. */
class ManualScheduler implements Scheduler {
  setTimeout(): unknown {
    return 0;
  }
  clearTimeout(): void {}
}

class Device {
  readonly persistence = new MemoryPersistence();
  readonly clock: ManualClock;
  app!: ClientApp;

  constructor(start: number) {
    this.clock = new ManualClock(start);
  }

  async boot(server: FakeServer, name: string): Promise<this> {
    this.app = await ClientApp.boot({
      apiBaseUrl: "https://api.test",
      storage: new MemoryStorage(),
      persistence: this.persistence,
      scheduler: new ManualScheduler(),
      clock: this.clock,
      calendar: new UtcCalendar(),
      ids: new SequentialIdGenerator(name),
      fetch: server.fetch,
    });
    return this;
  }
}

const START = Date.UTC(2026, 10, 9, 9, 0);

describe("sync", () => {
  test("data created offline before sign-in reaches a second device", async () => {
    const server = new FakeServer();
    const a = await new Device(START).boot(server, "a");
    const quest = a.app.workspace.quests.create({
      title: "Launch",
      milestone: "",
      why: "",
      icon: "◆",
      color: "#e8b04b",
      weeklyHours: 10,
    });
    expect(quest.ok).toBe(true);
    await a.app.auth.signIn({ email: "b@x.ch", password: "pw" });
    await a.app.sync.syncNow();

    const b = await new Device(START).boot(server, "b");
    await b.app.auth.signIn({ email: "b@x.ch", password: "pw" });
    await b.app.sync.syncNow();
    expect(b.app.workspace.quests.active().map((q) => q.title)).toEqual(["Launch"]);
    expect(
      b.app.workspace.quests
        .goals()
        .targetFor(b.app.workspace.quests.active()[0]!.id, b.app.workspace.context.today()).hours,
    ).toBe(10);
  });

  test("offline status and outbox replay", async () => {
    const server = new FakeServer();
    const a = await new Device(START).boot(server, "a");
    await a.app.auth.signIn({ email: "b@x.ch", password: "pw" });
    server.online = false;
    a.app.workspace.tasks.add({
      title: "x",
      questId: null,
      destination: { kind: "pool" },
      position: "bottom",
    });
    await a.app.sync.syncNow();
    expect(a.app.sync.current).toBe(SyncStatus.Offline);
    expect((await a.persistence.loadOutbox()).length).toBeGreaterThan(0);
    server.online = true;
    await a.app.sync.syncNow();
    expect(a.app.sync.current).toBe(SyncStatus.Idle);
    expect(await a.persistence.loadOutbox()).toHaveLength(0);
  });

  test("timers started offline on two devices are reconciled after sync", async () => {
    const server = new FakeServer();
    const a = await new Device(START).boot(server, "a");
    const b = await new Device(START).boot(server, "b");
    await a.app.auth.signIn({ email: "b@x.ch", password: "pw" });
    await b.app.auth.signIn({ email: "b@x.ch", password: "pw" });
    const ta = a.app.workspace.tasks.add({
      title: "a",
      questId: null,
      destination: { kind: "pool" },
      position: "bottom",
    });
    const tb = b.app.workspace.tasks.add({
      title: "b",
      questId: null,
      destination: { kind: "pool" },
      position: "bottom",
    });
    if (!ta.ok || !tb.ok) throw new Error("task");
    a.app.workspace.tracking.focus(ta.value).press();
    b.clock.advance(10 * 60_000);
    b.app.workspace.tracking.focus(tb.value).press();
    await a.app.sync.syncNow();
    await b.app.sync.syncNow();
    await a.app.sync.syncNow();
    expect(a.app.workspace.tracking.tracker.running()?.taskId).toBe(tb.value.id);
    expect(b.app.workspace.tracking.tracker.running()?.taskId).toBe(tb.value.id);
    expect(a.app.workspace.tracking.tracker.trackedFor(ta.value.id).minutes).toBe(10);
  });

  test("data survives a restart", async () => {
    const server = new FakeServer();
    const d = await new Device(START).boot(server, "a");
    d.app.workspace.tasks.add({
      title: "persist me",
      questId: null,
      destination: { kind: "pool" },
      position: "bottom",
    });
    await d.app.persister.flushed();
    await d.boot(server, "a2");
    expect(d.app.workspace.tasks.pool().map((t) => t.title)).toEqual(["persist me"]);
  });
});
