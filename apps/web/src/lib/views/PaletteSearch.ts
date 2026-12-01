import type { Workspace } from "@aplomb/core";
import type { I18n } from "#lib/i18n/I18n.svelte.ts";
import type { MessageKey } from "#lib/i18n/en.ts";

export const PaletteKind = {
  Page: "page",
  Task: "task",
  Quest: "quest",
  Create: "create",
  Undo: "undo",
} as const;
export type PaletteKind = (typeof PaletteKind)[keyof typeof PaletteKind];

export interface PaletteItem {
  readonly id: string;
  readonly kind: PaletteKind;
  readonly label: string;
  readonly hint: string;
  readonly href: string | null;
}

/** Builds command palette results (FR-05): pages, tasks, quests and quick-add. */
export class PaletteSearch {
  static readonly LIMIT = 12;
  static readonly PAGES: readonly { href: string; key: MessageKey }[] = [
    { href: "/", key: "nav.home" },
    { href: "/plan", key: "nav.plan" },
    { href: "/calendar", key: "nav.calendar" },
    { href: "/focus", key: "nav.focus" },
    { href: "/quests", key: "nav.quests" },
    { href: "/review", key: "nav.review" },
    { href: "/settings", key: "nav.settings" },
  ];

  readonly #ws: Workspace;
  readonly #i18n: I18n;

  constructor(ws: Workspace, i18n: I18n) {
    this.#ws = ws;
    this.#i18n = i18n;
  }

  search(query: string): PaletteItem[] {
    const q = query.trim().toLocaleLowerCase();
    const matches = (text: string) => q.length === 0 || text.toLocaleLowerCase().includes(q);
    const pages = PaletteSearch.PAGES.map((page) => ({ page, label: this.#i18n.t(page.key) }))
      .filter(({ label }) => matches(label))
      .map(({ page, label }) => ({
        id: `page:${page.href}`,
        kind: PaletteKind.Page,
        label: this.#i18n.t("palette.goTo", { page: label }),
        hint: "",
        href: page.href,
      }));
    const quests = this.#ws.quests
      .all()
      .filter((x) => matches(x.title))
      .map((quest) => ({
        id: `quest:${quest.id}`,
        kind: PaletteKind.Quest,
        label: `${quest.icon} ${quest.title}`,
        hint: this.#i18n.t("nav.quests"),
        href: "/quests",
      }));
    const tasks =
      q.length === 0
        ? []
        : this.#ws.tasks
            .all()
            .filter((x) => !x.isDone() && matches(x.title))
            .map((task) => ({
              id: `task:${task.id}`,
              kind: PaletteKind.Task,
              label: task.title,
              hint: task.isInPool()
                ? this.#i18n.t("plan.pool")
                : this.#i18n.shortDate(task.placement.date),
              href: `/focus/${encodeURIComponent(task.id)}`,
            }));
    const create: PaletteItem[] =
      q.length > 0
        ? [
            {
              id: "create",
              kind: PaletteKind.Create,
              label: this.#i18n.t("palette.newTask", { title: query.trim() }),
              hint: "",
              href: null,
            },
          ]
        : [];
    const latest = this.#ws.undo.latest;
    const undoLabel = latest ? this.#i18n.t("palette.undo", { subject: latest.subject }) : "";
    const undo: PaletteItem[] =
      latest && matches(undoLabel)
        ? [
            {
              id: `undo:${latest.id}`,
              kind: PaletteKind.Undo,
              label: undoLabel,
              hint: "",
              href: null,
            },
          ]
        : [];
    return [...undo, ...tasks, ...quests, ...pages, ...create].slice(0, PaletteSearch.LIMIT);
  }
}
