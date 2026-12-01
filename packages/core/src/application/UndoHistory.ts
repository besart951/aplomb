import { Emitter } from "../shared/Emitter.ts";
import type { CollectionMap, CollectionName, StoredRecord } from "../store/Collections.ts";
import type { RecordStore, RecordWrite } from "../store/RecordStore.ts";

export const UndoLabel = {
  TaskDeleted: "taskDeleted",
  TaskCompleted: "taskCompleted",
  TaskMoved: "taskMoved",
  QuestCompleted: "questCompleted",
  EntryDeleted: "entryDeleted",
} as const;
export type UndoLabel = (typeof UndoLabel)[keyof typeof UndoLabel];

export interface UndoEntry {
  readonly id: number;
  readonly label: UndoLabel;
  /** Human-readable subject, e.g. the task title. */
  readonly subject: string;
  readonly previous: readonly RecordWrite[];
}

/**
 * Command-style undo for user actions: records the state every touched record
 * had before the action and restores it as a new local write, so the undo also
 * syncs to other devices. Replaces confirmation dialogs for reversible actions.
 */
export class UndoHistory {
  static readonly LIMIT = 20;

  readonly changed = new Emitter<UndoEntry | undefined>();
  readonly #store: RecordStore;
  readonly #entries: UndoEntry[] = [];
  #nextId = 1;

  constructor(store: RecordStore) {
    this.#store = store;
  }

  get latest(): UndoEntry | undefined {
    return this.#entries.at(-1);
  }

  /** Runs the action and remembers how to revert it. */
  record<T>(label: UndoLabel, subject: string, action: () => T): T {
    const previous = new Map<string, RecordWrite>();
    const unsubscribe = this.#store.writes.subscribe((write) => {
      const key = `${write.collection}/${write.id}`;
      if (!previous.has(key)) previous.set(key, write);
    });
    let result: T;
    try {
      result = action();
    } finally {
      unsubscribe();
    }
    if (previous.size > 0) {
      this.#entries.push({ id: this.#nextId++, label, subject, previous: [...previous.values()] });
      if (this.#entries.length > UndoHistory.LIMIT) this.#entries.shift();
      this.changed.emit(this.latest);
    }
    return result;
  }

  /** Reverts the latest action; returns it, or undefined when there is nothing to undo. */
  undo(entryId?: number): UndoEntry | undefined {
    const entry = this.latest;
    if (!entry || (entryId !== undefined && entry.id !== entryId)) return undefined;
    this.#entries.pop();
    this.#store.batch(() => {
      for (const write of [...entry.previous].reverse()) this.#restore(write);
    });
    this.changed.emit(this.latest);
    return entry;
  }

  #restore(write: RecordWrite): void {
    const previous: StoredRecord | undefined = write.previous;
    if (!previous || previous.deleted || !previous.data) {
      this.#store.remove(write.collection, write.id);
      return;
    }
    this.#store.put(
      write.collection as CollectionName,
      previous.data as CollectionMap[CollectionName] & { id: string },
    );
  }
}
