import { DailyMinimums } from "../domain/DailyMinimums.ts";
import { Quest, type QuestDraft } from "../domain/Quest.ts";
import { GoalHistory } from "../domain/WeeklyTarget.ts";
import { OrderKeys } from "../planning/OrderKeys.ts";
import { HexColor } from "../shared/HexColor.ts";
import { Results, type Result } from "../shared/Result.ts";
import type { LocalDate } from "../shared/LocalDate.ts";
import type { AppContext } from "./Context.ts";
import { AppErrorKind, type AppError } from "./Errors.ts";
import type { SettingsService } from "./SettingsService.ts";

export interface QuestInput {
  readonly title: string;
  readonly milestone: string;
  readonly why: string;
  readonly icon: string;
  readonly color: string;
  /** FR-41: input goal in hours per week (ignored when daily minimums are set). */
  readonly weeklyHours: number;
  /** Minimum minutes per weekday, Monday … Sunday; all zero or omitted = weekly goal only. */
  readonly dailyMinutes?: readonly number[];
}

/** Facade for the quest module (FR-28 … FR-32, FR-41). */
export class QuestService {
  readonly #ctx: AppContext;
  readonly #settings: SettingsService;

  constructor(ctx: AppContext, settings: SettingsService) {
    this.#ctx = ctx;
    this.#settings = settings;
  }

  active(): Quest[] {
    return OrderKeys.sorted(this.#ctx.repos.quests.all().filter((q) => q.isActive()));
  }

  completed(): Quest[] {
    return this.#ctx.repos.quests
      .all()
      .filter((q) => !q.isActive())
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  }

  all(): Quest[] {
    return this.#ctx.repos.quests.all();
  }

  get(id: string): Quest | undefined {
    return this.#ctx.repos.quests.get(id);
  }

  goals(): GoalHistory {
    return new GoalHistory(this.#ctx.repos.targets.all());
  }

  create(input: QuestInput): Result<Quest, AppError> {
    const limit = this.#settings.current().maxActiveQuests;
    if (this.active().length >= limit)
      return Results.err({ kind: AppErrorKind.ActiveQuestLimit, limit });
    const validated = this.#validate(input);
    if (!validated.ok) return validated;
    const quest = Quest.create(
      this.#ctx.ids.next(),
      validated.value,
      OrderKeys.last(this.active()),
      this.#ctx.now(),
    );
    this.#ctx.store.batch(() => {
      this.#ctx.repos.quests.save(quest);
      this.#setTarget(quest.id, input, this.#ctx.today());
    });
    return Results.ok(quest);
  }

  edit(id: string, input: QuestInput): Result<Quest, AppError> {
    const quest = this.get(id);
    if (!quest) return Results.err({ kind: AppErrorKind.NotFound, id });
    const validated = this.#validate(input);
    if (!validated.ok) return validated;
    quest.edit(validated.value);
    this.#ctx.store.batch(() => {
      this.#ctx.repos.quests.save(quest);
      const today = this.#ctx.today();
      const goals = this.goals();
      const minimums = DailyMinimums.ofMinutes(input.dailyMinutes);
      const changed =
        !goals.minimumsFor(id, today).equals(minimums) ||
        Math.round(goals.targetFor(id, today).minutes) !== QuestService.#weeklyMinutes(input);
      if (changed) this.#setTarget(id, input, today);
    });
    return Results.ok(quest);
  }

  complete(id: string): void {
    const quest = this.get(id);
    if (!quest) return;
    quest.complete(this.#ctx.now());
    this.#ctx.repos.quests.save(quest);
  }

  reopen(id: string): Result<void, AppError> {
    const quest = this.get(id);
    if (!quest) return Results.err({ kind: AppErrorKind.NotFound, id });
    const limit = this.#settings.current().maxActiveQuests;
    if (this.active().length >= limit)
      return Results.err({ kind: AppErrorKind.ActiveQuestLimit, limit });
    quest.reopen();
    this.#ctx.repos.quests.save(quest);
    return Results.okVoid();
  }

  /** Drag-and-drop in the quest list (FR-29). */
  move(id: string, index: number): void {
    const quest = this.get(id);
    if (!quest) return;
    quest.moveTo(
      OrderKeys.at(
        this.active().filter((q) => q.id !== id),
        index,
      ),
    );
    this.#ctx.repos.quests.save(quest);
  }

  #setTarget(questId: string, input: QuestInput, fromWeek: LocalDate): void {
    const minimums = DailyMinimums.ofMinutes(input.dailyMinutes);
    this.#ctx.repos.targets.save({
      id: GoalHistory.recordId(questId, fromWeek),
      questId,
      minutesPerWeek: QuestService.#weeklyMinutes(input),
      validFrom: fromWeek.startOfWeek().toString(),
      ...(minimums.isSet() ? { minutesByWeekday: minimums.toMinutes() } : {}),
    });
  }

  /** Daily minimums, when set, define the weekly goal. */
  static #weeklyMinutes(input: QuestInput): number {
    const minimums = DailyMinimums.ofMinutes(input.dailyMinutes);
    if (minimums.isSet()) return Math.round(minimums.total().minutes);
    return Math.max(0, Math.round(input.weeklyHours * 60));
  }

  #validate(input: QuestInput): Result<Required<QuestDraft>, AppError> {
    const title = input.title.trim();
    if (title.length === 0) return Results.err({ kind: AppErrorKind.EmptyTitle });
    const color = HexColor.parse(input.color);
    if (!color) return Results.err({ kind: AppErrorKind.InvalidColor, value: input.color });
    return Results.ok({
      title,
      milestone: input.milestone,
      why: input.why,
      icon: input.icon || "◆",
      color,
    });
  }
}
