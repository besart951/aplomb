import type { NoteSnapshot } from "../domain/Note.ts";
import type { Quest } from "../domain/Quest.ts";
import type { RecurringTask } from "../domain/Recurrence.ts";
import type { Task } from "../domain/Task.ts";
import type { TaskEventSnapshot } from "../domain/TaskEvent.ts";
import type { TimeEntry } from "../domain/TimeEntry.ts";
import type { WeeklyTargetSnapshot } from "../domain/WeeklyTarget.ts";
import { EntityRepository } from "../store/EntityRepository.ts";
import {
  PlainMapper,
  QuestMapper,
  RecurringTaskMapper,
  TaskMapper,
  TimeEntryMapper,
} from "../store/Mappers.ts";
import type { RecordStore } from "../store/RecordStore.ts";

/** All repositories over one {@link RecordStore}. */
export class Repositories {
  readonly quests: EntityRepository<"quests", Quest>;
  readonly tasks: EntityRepository<"tasks", Task>;
  readonly timeEntries: EntityRepository<"timeEntries", TimeEntry>;
  readonly taskEvents: EntityRepository<"taskEvents", TaskEventSnapshot>;
  readonly notes: EntityRepository<"notes", NoteSnapshot>;
  readonly recurring: EntityRepository<"recurring", RecurringTask>;
  readonly targets: EntityRepository<"targets", WeeklyTargetSnapshot>;

  constructor(store: RecordStore) {
    this.quests = new EntityRepository(store, "quests", new QuestMapper());
    this.tasks = new EntityRepository(store, "tasks", new TaskMapper());
    this.timeEntries = new EntityRepository(store, "timeEntries", new TimeEntryMapper());
    this.taskEvents = new EntityRepository(
      store,
      "taskEvents",
      new PlainMapper<TaskEventSnapshot>(),
    );
    this.notes = new EntityRepository(store, "notes", new PlainMapper<NoteSnapshot>());
    this.recurring = new EntityRepository(store, "recurring", new RecurringTaskMapper());
    this.targets = new EntityRepository(store, "targets", new PlainMapper<WeeklyTargetSnapshot>());
  }
}
