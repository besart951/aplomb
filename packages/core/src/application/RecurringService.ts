import { RecurringTask, type RecurrenceRule } from "../domain/Recurrence.ts";
import type { AppContext } from "./Context.ts";

export interface RecurringInput {
  readonly title: string;
  readonly questId: string | null;
  readonly rule: RecurrenceRule;
}

/** FR-11: manage recurring task templates. */
export class RecurringService {
  readonly #ctx: AppContext;

  constructor(ctx: AppContext) {
    this.#ctx = ctx;
  }

  all(): RecurringTask[] {
    return this.#ctx.repos.recurring.all().sort((a, b) => a.title.localeCompare(b.title));
  }

  create(input: RecurringInput): RecurringTask | undefined {
    if (input.title.trim().length === 0) return undefined;
    const template = RecurringTask.fromSnapshot({
      id: this.#ctx.ids.next(),
      title: input.title.trim(),
      questId: input.questId,
      rule: input.rule,
      startsOn: this.#ctx.today().toString(),
      active: true,
    });
    this.#ctx.repos.recurring.save(template);
    return template;
  }

  update(id: string, input: RecurringInput & { readonly active: boolean }): void {
    const current = this.#ctx.repos.recurring.get(id);
    if (!current) return;
    this.#ctx.repos.recurring.save(
      RecurringTask.fromSnapshot({ ...current.toSnapshot(), ...input, title: input.title.trim() }),
    );
  }

  remove(id: string): void {
    this.#ctx.repos.recurring.remove(id);
  }
}
