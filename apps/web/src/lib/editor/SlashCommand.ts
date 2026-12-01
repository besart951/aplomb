import type { Editor, Range } from "@tiptap/core";
// Type-only: these packages augment ChainedCommands with the block commands used below.
import type {} from "@tiptap/starter-kit";
import type {} from "@tiptap/extension-list";
import { ExhaustiveCheck } from "@aplomb/core";
import type { MessageKey } from "#lib/i18n/en.ts";

export const SlashCommandId = {
  Text: "text",
  Heading1: "h1",
  Heading2: "h2",
  Heading3: "h3",
  Bullets: "bullets",
  Numbers: "numbers",
  Todo: "todo",
  Quote: "quote",
  Code: "code",
  Divider: "divider",
} as const;
export type SlashCommandId = (typeof SlashCommandId)[keyof typeof SlashCommandId];

/** One entry of the "/" menu: what it is called, the Markdown shortcut it teaches, and what it does. */
export class SlashCommand {
  static readonly ALL: readonly SlashCommand[] = [
    new SlashCommand(SlashCommandId.Text, "slash.text", "¶", "", "paragraph text absatz"),
    new SlashCommand(
      SlashCommandId.Heading1,
      "slash.h1",
      "H1",
      "#",
      "h1 heading title überschrift titel",
    ),
    new SlashCommand(
      SlashCommandId.Heading2,
      "slash.h2",
      "H2",
      "##",
      "h2 heading subtitle überschrift",
    ),
    new SlashCommand(SlashCommandId.Heading3, "slash.h3", "H3", "###", "h3 heading überschrift"),
    new SlashCommand(
      SlashCommandId.Bullets,
      "slash.bullets",
      "•",
      "-",
      "bullet list ul aufzählung liste punkt",
    ),
    new SlashCommand(
      SlashCommandId.Numbers,
      "slash.numbers",
      "1.",
      "1.",
      "numbered ordered list ol nummeriert liste",
    ),
    new SlashCommand(
      SlashCommandId.Todo,
      "slash.todo",
      "☐",
      "[ ]",
      "todo task checkbox checklist aufgabe checkliste",
    ),
    new SlashCommand(SlashCommandId.Quote, "slash.quote", "❝", ">", "quote blockquote zitat"),
    new SlashCommand(SlashCommandId.Code, "slash.code", "</>", "```", "code block snippet"),
    new SlashCommand(
      SlashCommandId.Divider,
      "slash.divider",
      "—",
      "---",
      "divider rule line border hr separator trennlinie linie rahmen",
    ),
  ];

  readonly id: SlashCommandId;
  readonly label: MessageKey;
  readonly glyph: string;
  readonly markdown: string;
  readonly #keywords: string;

  private constructor(
    id: SlashCommandId,
    label: MessageKey,
    glyph: string,
    markdown: string,
    keywords: string,
  ) {
    this.id = id;
    this.label = label;
    this.glyph = glyph;
    this.markdown = markdown;
    this.#keywords = keywords;
  }

  /** Commands whose translated label or keywords contain every word of the query. */
  static filter(query: string, translate: (key: MessageKey) => string): SlashCommand[] {
    const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return SlashCommand.ALL.filter((command) => {
      const haystack = `${translate(command.label)} ${command.#keywords}`.toLocaleLowerCase();
      return words.every((word) => haystack.includes(word));
    });
  }

  /** Replaces the typed "/query" with this block. */
  run(editor: Editor, range: Range): void {
    const chain = editor.chain().focus().deleteRange(range);
    switch (this.id) {
      case SlashCommandId.Text:
        chain.setParagraph().run();
        return;
      case SlashCommandId.Heading1:
        chain.setHeading({ level: 1 }).run();
        return;
      case SlashCommandId.Heading2:
        chain.setHeading({ level: 2 }).run();
        return;
      case SlashCommandId.Heading3:
        chain.setHeading({ level: 3 }).run();
        return;
      case SlashCommandId.Bullets:
        chain.toggleBulletList().run();
        return;
      case SlashCommandId.Numbers:
        chain.toggleOrderedList().run();
        return;
      case SlashCommandId.Todo:
        chain.toggleTaskList().run();
        return;
      case SlashCommandId.Quote:
        chain.toggleBlockquote().run();
        return;
      case SlashCommandId.Code:
        chain.toggleCodeBlock().run();
        return;
      case SlashCommandId.Divider:
        chain.setHorizontalRule().run();
        return;
      default:
        ExhaustiveCheck.never(this.id);
    }
  }
}
