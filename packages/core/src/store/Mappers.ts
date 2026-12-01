import { Quest, type QuestSnapshot } from "../domain/Quest.ts";
import { RecurringTask, type RecurringTaskSnapshot } from "../domain/Recurrence.ts";
import { Task, type TaskSnapshot } from "../domain/Task.ts";
import { TimeEntry, type TimeEntrySnapshot } from "../domain/TimeEntry.ts";
import type { SnapshotMapper } from "./EntityRepository.ts";

export class QuestMapper implements SnapshotMapper<QuestSnapshot, Quest> {
  fromSnapshot(s: QuestSnapshot): Quest {
    return Quest.fromSnapshot(s);
  }
  toSnapshot(e: Quest): QuestSnapshot {
    return e.toSnapshot();
  }
}

export class TaskMapper implements SnapshotMapper<TaskSnapshot, Task> {
  fromSnapshot(s: TaskSnapshot): Task {
    return Task.fromSnapshot(s);
  }
  toSnapshot(e: Task): TaskSnapshot {
    return e.toSnapshot();
  }
}

export class TimeEntryMapper implements SnapshotMapper<TimeEntrySnapshot, TimeEntry> {
  fromSnapshot(s: TimeEntrySnapshot): TimeEntry {
    return TimeEntry.fromSnapshot(s);
  }
  toSnapshot(e: TimeEntry): TimeEntrySnapshot {
    return e.toSnapshot();
  }
}

export class RecurringTaskMapper implements SnapshotMapper<RecurringTaskSnapshot, RecurringTask> {
  fromSnapshot(s: RecurringTaskSnapshot): RecurringTask {
    return RecurringTask.fromSnapshot(s);
  }
  toSnapshot(e: RecurringTask): RecurringTaskSnapshot {
    return e.toSnapshot();
  }
}

/** Identity mapper for collections that are plain records. */
export class PlainMapper<S> implements SnapshotMapper<S, S> {
  fromSnapshot(s: S): S {
    return s;
  }
  toSnapshot(e: S): S {
    return e;
  }
}
