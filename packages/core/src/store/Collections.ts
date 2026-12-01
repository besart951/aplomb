import type { NoteSnapshot } from "../domain/Note.ts";
import type { QuestSnapshot } from "../domain/Quest.ts";
import type { RecurringTaskSnapshot } from "../domain/Recurrence.ts";
import type { SettingsSnapshot } from "../domain/Settings.ts";
import type { TaskSnapshot } from "../domain/Task.ts";
import type { TaskEventSnapshot } from "../domain/TaskEvent.ts";
import type { TimeEntrySnapshot } from "../domain/TimeEntry.ts";
import type { WeeklyTargetSnapshot } from "../domain/WeeklyTarget.ts";

/** Every synced collection and the snapshot type it stores. */
export interface CollectionMap {
  quests: QuestSnapshot;
  tasks: TaskSnapshot;
  timeEntries: TimeEntrySnapshot;
  taskEvents: TaskEventSnapshot;
  notes: NoteSnapshot;
  recurring: RecurringTaskSnapshot;
  targets: WeeklyTargetSnapshot;
  settings: SettingsSnapshot;
}

export type CollectionName = keyof CollectionMap;

export class Collections {
  static readonly ALL: readonly CollectionName[] = [
    "quests",
    "tasks",
    "timeEntries",
    "taskEvents",
    "notes",
    "recurring",
    "targets",
    "settings",
  ];

  static isName(value: string): value is CollectionName {
    return (Collections.ALL as readonly string[]).includes(value);
  }
}

/** A stored record: the snapshot plus sync metadata. */
export interface StoredRecord<C extends CollectionName = CollectionName> {
  readonly collection: C;
  readonly id: string;
  readonly hlc: string;
  readonly deleted: boolean;
  readonly data: CollectionMap[C] | null;
}
