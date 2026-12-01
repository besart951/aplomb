import { Extension, type Editor, type Range } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion, {
  exitSuggestion,
  type SuggestionKeyDownProps,
  type SuggestionProps,
} from "@tiptap/suggestion";
import type { MessageKey } from "#lib/i18n/en.ts";
import { SlashCommand } from "./SlashCommand.ts";

/**
 * View model of the "/" command menu. Focus stays in the editor while you type
 * the query, so the list is a listbox driven by aria-activedescendant on the
 * editor (Arrow keys, Enter/Tab, Escape); Tiptap's Suggestion plugin finds the
 * trigger and the query.
 */
export class SlashMenu {
  static readonly LIST_ID = "slash-menu-list";
  static readonly KEY = new PluginKey("slash-menu");

  open = $state(false);
  items = $state<readonly SlashCommand[]>([]);
  active = $state(0);
  /** Caret position the menu is anchored to (viewport px). */
  caret = $state({ x: 0, y: 0, height: 0 });

  readonly #translate: (key: MessageKey) => string;
  #editor: Editor | null = null;
  #range: Range | null = null;

  constructor(translate: (key: MessageKey) => string) {
    this.#translate = translate;
  }

  static optionId(index: number): string {
    return `${SlashMenu.LIST_ID}-${index}`;
  }

  /** The Tiptap extension wiring "/" to this menu. */
  extension(): Extension {
    const items = ({ query }: { query: string }) => SlashCommand.filter(query, this.#translate);
    const render = () => ({
      onStart: (props: SuggestionProps<SlashCommand, SlashCommand>) => this.#show(props),
      onUpdate: (props: SuggestionProps<SlashCommand, SlashCommand>) => this.#show(props),
      onKeyDown: (props: SuggestionKeyDownProps) => this.#key(props),
      onExit: () => this.#hide(),
    });
    return Extension.create({
      name: "slashMenu",
      addProseMirrorPlugins() {
        return [
          Suggestion<SlashCommand, SlashCommand>({
            editor: this.editor,
            pluginKey: SlashMenu.KEY,
            char: "/",
            items,
            command: ({ editor, range, props }) => props.run(editor, range),
            render,
          }),
        ];
      },
    });
  }

  choose(index: number): void {
    const command = this.items[index];
    if (!command || !this.#editor || !this.#range) return;
    command.run(this.#editor, this.#range);
  }

  #show(props: SuggestionProps<SlashCommand, SlashCommand>): void {
    this.#editor = props.editor;
    this.#range = props.range;
    const changed =
      props.items.length !== this.items.length ||
      props.items.some((item, i) => item !== this.items[i]);
    this.items = props.items;
    if (changed) this.active = 0;
    const rect = props.clientRect?.();
    if (rect) this.caret = { x: rect.left, y: rect.top, height: rect.height };
    this.open = true;
    this.#syncEditorAria();
  }

  #hide(): void {
    this.open = false;
    this.#range = null;
    this.#syncEditorAria();
  }

  #key({ event }: SuggestionKeyDownProps): boolean {
    if (!this.open) return false;
    const count = this.items.length;
    switch (event.key) {
      case "ArrowDown":
        if (count) this.active = (this.active + 1) % count;
        break;
      case "ArrowUp":
        if (count) this.active = (this.active - 1 + count) % count;
        break;
      case "Home":
        this.active = 0;
        break;
      case "End":
        this.active = Math.max(0, count - 1);
        break;
      case "Enter":
      case "Tab":
        if (!count) return false;
        this.choose(this.active);
        return true;
      case "Escape":
        if (this.#editor) exitSuggestion(this.#editor.view, SlashMenu.KEY);
        this.#hide();
        return true;
      default:
        return false;
    }
    this.#syncEditorAria();
    return true;
  }

  /** The editor stays focused; it points at the listbox and its active option. */
  #syncEditorAria(): void {
    const dom = this.#editor?.view.dom;
    if (!dom) return;
    if (this.open && this.items.length) {
      dom.setAttribute("aria-controls", SlashMenu.LIST_ID);
      dom.setAttribute("aria-activedescendant", SlashMenu.optionId(this.active));
    } else {
      dom.removeAttribute("aria-controls");
      dom.removeAttribute("aria-activedescendant");
    }
  }
}
