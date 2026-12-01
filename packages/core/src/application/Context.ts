import type { Calendar } from "../shared/Calendar.ts";
import type { Clock } from "../shared/Clock.ts";
import type { IdGenerator } from "../shared/IdGenerator.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import type { RecordStore } from "../store/RecordStore.ts";
import type { Repositories } from "./Repositories.ts";

/** Shared collaborators of all application services. */
export class AppContext {
  readonly store: RecordStore;
  readonly repos: Repositories;
  readonly clock: Clock;
  readonly calendar: Calendar;
  readonly ids: IdGenerator;

  constructor(
    store: RecordStore,
    repos: Repositories,
    clock: Clock,
    calendar: Calendar,
    ids: IdGenerator,
  ) {
    this.store = store;
    this.repos = repos;
    this.clock = clock;
    this.calendar = calendar;
    this.ids = ids;
  }

  now(): number {
    return this.clock.now();
  }

  today(): LocalDate {
    return this.calendar.dateOf(this.clock.now());
  }
}
