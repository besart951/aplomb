import { describe, expect, test } from "vite-plus/test";
import { HybridClock, ManualClock, RecordStore } from "../src/index.ts";

const quest = (id: string, title: string) => ({
  id,
  title,
  milestone: "",
  why: "",
  icon: "◆",
  color: "#e8b04b",
  status: "active" as const,
  orderKey: "a0",
  createdAt: 0,
  completedAt: null,
});

describe("RecordStore", () => {
  test("last writer wins across devices", () => {
    const clockA = new ManualClock(1000);
    const a = new RecordStore(new HybridClock(clockA, "a"));
    const b = new RecordStore(new HybridClock(new ManualClock(2000), "b"));
    a.put("quests", quest("q", "from a"));
    b.put("quests", quest("q", "from b"));
    a.merge(b.allRecords());
    b.merge(a.allRecords());
    expect(a.get("quests", "q")?.title).toBe("from b");
    expect(b.get("quests", "q")?.title).toBe("from b");
  });

  test("tombstones hide records and propagate", () => {
    const a = new RecordStore(new HybridClock(new ManualClock(1), "a"));
    const b = new RecordStore(new HybridClock(new ManualClock(1), "b"));
    a.put("quests", quest("q", "x"));
    b.merge(a.allRecords());
    a.remove("quests", "q");
    b.merge(a.allRecords());
    expect(b.get("quests", "q")).toBeUndefined();
    expect(b.knows("quests", "q")).toBe(true);
  });

  test("batch emits one change", () => {
    const store = new RecordStore(new HybridClock(new ManualClock(1), "a"));
    const seen: number[] = [];
    store.changes.subscribe((c) => seen.push(c.records.length));
    store.batch(() => {
      store.put("quests", quest("1", "a"));
      store.put("quests", quest("2", "b"));
    });
    expect(seen).toEqual([2]);
  });
});
