import { ExhaustiveCheck, FocusAction, FocusStateKind, UndoLabel, type Task } from "@aplomb/core";
import type { MessageKey } from "#lib/i18n/en.ts";
import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";

/** View model of the single-task focus screen (FR-20 … FR-24). */
export class FocusView {
  readonly #rt: AppRuntime;
  readonly #taskId: () => string | undefined;

  constructor(rt: AppRuntime, taskId: () => string | undefined) {
    this.#rt = rt;
    this.#taskId = taskId;
  }

  readonly task: Task | undefined = $derived.by(() => {
    const rt = this.#rt;
    const id = this.#taskId();
    return rt.read(() => (id ? rt.ws.tasks.get(id) : rt.ws.tracking.nextAfter(rt.today)));
  });

  readonly quest = $derived.by(() => {
    const rt = this.#rt;
    const questId = this.task?.questId;
    return rt.read(() => (questId ? rt.ws.quests.get(questId) : undefined));
  });

  readonly timer = $derived.by(() => {
    const rt = this.#rt;
    const task = this.task;
    return rt.live(() => {
      if (!task) return null;
      const focus = rt.ws.tracking.focus(task);
      return { state: focus.state.kind, action: focus.state.action, elapsed: focus.elapsed };
    });
  });

  readonly note = $derived.by(() => {
    const rt = this.#rt;
    const id = this.task?.id;
    return rt.read(() => (id ? (rt.ws.notes.of(id)?.html ?? "") : ""));
  });

  readonly mustDone = $derived.by(() => {
    const rt = this.#rt;
    return rt.read(() => rt.ws.tracking.mustDone(rt.today) && !this.task?.isQuestWork());
  });

  static statusKey(state: FocusStateKind): MessageKey {
    switch (state) {
      case FocusStateKind.Idle:
        return "focus.status.idle";
      case FocusStateKind.Running:
        return "focus.status.running";
      case FocusStateKind.Paused:
        return "focus.status.paused";
      default:
        return ExhaustiveCheck.never(state);
    }
  }

  static actionKey(action: FocusAction): MessageKey {
    switch (action) {
      case FocusAction.Start:
        return "focus.start";
      case FocusAction.Pause:
        return "focus.pause";
      case FocusAction.Resume:
        return "focus.resume";
      default:
        return ExhaustiveCheck.never(action);
    }
  }

  press(): void {
    if (this.task) this.#rt.ws.tracking.focus(this.task).press();
  }

  /** Completes and returns the id of the next task (or undefined when the queue is empty). */
  complete(): string | undefined {
    const task = this.task;
    if (!task) return undefined;
    return this.#rt.perform(UndoLabel.TaskCompleted, task.title, () =>
      this.#rt.ws.tracking.completeAndNext(task.id, this.#rt.today),
    )?.id;
  }

  /** A finished task can still be worked on; reopening puts it back into the open list. */
  reopen(): void {
    if (this.task) this.#rt.ws.tasks.reopen(this.task.id);
  }

  later(): string | undefined {
    if (!this.task) return undefined;
    return this.#rt.ws.tracking.deferAndNext(this.task.id, this.#rt.today)?.id;
  }

  saveNote(html: string): void {
    if (this.task) this.#rt.ws.notes.save(this.task.id, html);
  }
}
