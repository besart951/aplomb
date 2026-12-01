import { Section, Sections, type Task } from "@aplomb/core";
import type { DropTarget } from "#lib/dnd/SortableBoard.ts";
import { SortableBoard } from "#lib/dnd/SortableBoard.ts";
import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";
import { LocalFlag } from "#lib/runtime/LocalFlag.svelte.ts";

interface SectionTasks {
  readonly open: readonly Task[];
  readonly done: readonly Task[];
}

/** View model of the daily workspace (FR-12 … FR-19). */
export class HomeView {
  readonly bonusCollapsed = new LocalFlag("home.bonusCollapsed", false);
  readonly doneCollapsed = new LocalFlag("home.doneCollapsed", true);
  readonly board: SortableBoard;
  readonly #rt: AppRuntime;

  constructor(rt: AppRuntime) {
    this.#rt = rt;
    this.board = new SortableBoard(
      (target) => this.#drop(target),
      (label, position) => rt.announce(rt.i18n.t("task.moved", { title: label, position })),
    );
  }

  readonly tasks = $derived.by(() => {
    const rt = this.#rt;
    return rt.read(() => rt.ws.tasks.on(rt.today));
  });

  readonly questWork: SectionTasks = $derived(this.#split(Section.QuestWork));
  readonly bonus: SectionTasks = $derived(this.#split(Section.Bonus));

  readonly progress = $derived.by(() => {
    const rt = this.#rt;
    return rt.live(() => rt.ws.insights.dayProgress(rt.today));
  });

  readonly log = $derived.by(() => {
    const rt = this.#rt;
    return rt.live(() => rt.ws.insights.doneLog(rt.today));
  });

  readonly settings = $derived.by(() => {
    const rt = this.#rt;
    return rt.read(() => rt.ws.settings.current());
  });

  #split(section: Section): SectionTasks {
    const list = this.tasks.filter((t) => Sections.of(t) === section);
    return { open: list.filter((t) => !t.isDone()), done: list.filter((t) => t.isDone()) };
  }

  #drop(target: DropTarget): void {
    const task = this.#rt.ws.tasks.get(target.itemId);
    if (!task || Sections.of(task) !== target.zoneId) return;
    this.#rt.ws.tasks.drop(task.id, {
      destination: { kind: "day", day: this.#rt.today },
      beforeId: target.beforeId,
      afterId: target.afterId,
    });
  }
}
