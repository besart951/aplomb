import type { NoteSnapshot } from "../domain/Note.ts";
import type { AppContext } from "./Context.ts";

/** FR-24: one rich-text note per task. */
export class NoteService {
  readonly #ctx: AppContext;

  constructor(ctx: AppContext) {
    this.#ctx = ctx;
  }

  of(taskId: string): NoteSnapshot | undefined {
    return this.#ctx.repos.notes.get(taskId);
  }

  save(taskId: string, html: string): void {
    const current = this.of(taskId);
    if (current?.html === html) return;
    this.#ctx.repos.notes.save({ id: taskId, html, updatedAt: this.#ctx.now() });
  }
}
