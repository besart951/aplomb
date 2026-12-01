import { SortableBoard, type DropTarget } from "#lib/dnd/SortableBoard.ts";
import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";

export const QuestTab = {
  Active: "active",
  Completed: "completed",
} as const;
export type QuestTab = (typeof QuestTab)[keyof typeof QuestTab];

/** View model of the quest module (FR-28 … FR-32). */
export class QuestsView {
  tab = $state<QuestTab>(QuestTab.Active);
  readonly board: SortableBoard;
  readonly #rt: AppRuntime;

  constructor(rt: AppRuntime) {
    this.#rt = rt;
    this.board = new SortableBoard(
      (target) => this.#drop(target),
      (label, position) => rt.announce(rt.i18n.t("task.moved", { title: label, position })),
    );
  }

  readonly kpis = $derived.by(() => {
    const rt = this.#rt;
    return rt.live(() => rt.ws.insights.questKpis());
  });

  readonly active = $derived.by(() => {
    const rt = this.#rt;
    return rt.live(() => rt.ws.insights.questCards(rt.ws.quests.active()));
  });

  readonly completed = $derived.by(() => {
    const rt = this.#rt;
    return rt.read(() => rt.ws.insights.questCards(rt.ws.quests.completed()));
  });

  #drop(target: DropTarget): void {
    const ids = this.active.map((c) => c.quest.id).filter((id) => id !== target.itemId);
    const index = target.afterId ? ids.indexOf(target.afterId) : ids.length;
    this.#rt.ws.quests.move(target.itemId, index);
  }
}
