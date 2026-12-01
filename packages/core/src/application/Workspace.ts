import { QuestFirstStrategy } from "../planning/TaskQueue.ts";
import type { Calendar } from "../shared/Calendar.ts";
import type { Clock } from "../shared/Clock.ts";
import { DateRange } from "../shared/DateRange.ts";
import { HybridClock } from "../shared/HybridClock.ts";
import type { IdGenerator } from "../shared/IdGenerator.ts";
import { RecordStore } from "../store/RecordStore.ts";
import { AppContext } from "./Context.ts";
import { InsightsService } from "./InsightsService.ts";
import { NoteService } from "./NoteService.ts";
import { QuestService } from "./QuestService.ts";
import { RecurringService } from "./RecurringService.ts";
import { Repositories } from "./Repositories.ts";
import { SettingsService } from "./SettingsService.ts";
import { TaskService } from "./TaskService.ts";
import { TrackingService } from "./TrackingService.ts";
import { UndoHistory } from "./UndoHistory.ts";

export interface WorkspaceDeps {
  readonly clock: Clock;
  readonly calendar: Calendar;
  readonly ids: IdGenerator;
  /** Stable id of this device (part of every hybrid timestamp). */
  readonly deviceId: string;
}

/** Facade and composition root of the domain: one per signed-in user and device. */
export class Workspace {
  static readonly PLAN_AHEAD_DAYS = 7;

  readonly store: RecordStore;
  readonly context: AppContext;
  readonly settings: SettingsService;
  readonly quests: QuestService;
  readonly tasks: TaskService;
  readonly tracking: TrackingService;
  readonly notes: NoteService;
  readonly recurring: RecurringService;
  readonly insights: InsightsService;
  readonly undo: UndoHistory;

  constructor(deps: WorkspaceDeps) {
    this.store = new RecordStore(new HybridClock(deps.clock, deps.deviceId));
    this.context = new AppContext(
      this.store,
      new Repositories(this.store),
      deps.clock,
      deps.calendar,
      deps.ids,
    );
    this.settings = new SettingsService(this.context);
    this.quests = new QuestService(this.context, this.settings);
    this.tasks = new TaskService(this.context);
    this.tracking = new TrackingService(
      this.context,
      this.tasks,
      this.settings,
      new QuestFirstStrategy(),
    );
    this.notes = new NoteService(this.context);
    this.recurring = new RecurringService(this.context);
    this.insights = new InsightsService(this.context, this.quests, this.tasks, this.settings);
    this.undo = new UndoHistory(this.store);
  }

  /** Daily housekeeping: roll unfinished days into the pool, create recurring tasks, resolve timers. */
  startDay(): void {
    const today = this.context.today();
    this.tasks.rollOver(today);
    this.tasks.materializeRecurring(DateRange.days(today, Workspace.PLAN_AHEAD_DAYS));
    this.tracking.tracker.reconcile();
  }
}
