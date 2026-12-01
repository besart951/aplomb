<script lang="ts">
  import { Editor } from "@tiptap/core";
  import StarterKit from "@tiptap/starter-kit";
  import { TaskItem, TaskList } from "@tiptap/extension-list";
  import { Placeholder } from "@tiptap/extensions";
  import { SlashMenu } from "#lib/editor/SlashMenu.svelte.ts";
  import SlashMenuView from "#lib/editor/SlashMenu.svelte";
  import { onDestroy, onMount } from "svelte";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import type { MessageKey } from "#lib/i18n/en.ts";
  import { RovingToolbar } from "./RovingToolbar.ts";

  const { html, onchange }: { html: string; onchange: (html: string) => void } = $props();
  const rt = RuntimeContext.get();
  const t = (key: MessageKey) => rt.i18n.t(key);

  let host = $state<HTMLDivElement>();
  let editor = $state<Editor>();
  let tick = $state(0);
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const slash = new SlashMenu(t);

  interface Tool {
    readonly key: MessageKey;
    readonly glyph: string;
    readonly active: () => boolean;
    readonly run: (e: Editor) => void;
  }

  const tools: readonly (readonly Tool[])[] = [
    [
      { key: "editor.paragraph", glyph: "¶", active: () => !!editor?.isActive("paragraph"), run: (e) => e.chain().focus().setParagraph().run() },
      { key: "editor.heading", glyph: "H", active: () => !!editor?.isActive("heading"), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
    ],
    [
      { key: "editor.bold", glyph: "B", active: () => !!editor?.isActive("bold"), run: (e) => e.chain().focus().toggleBold().run() },
      { key: "editor.italic", glyph: "I", active: () => !!editor?.isActive("italic"), run: (e) => e.chain().focus().toggleItalic().run() },
      { key: "editor.strike", glyph: "S", active: () => !!editor?.isActive("strike"), run: (e) => e.chain().focus().toggleStrike().run() },
      { key: "editor.code", glyph: "</>", active: () => !!editor?.isActive("code"), run: (e) => e.chain().focus().toggleCode().run() },
    ],
    [
      { key: "editor.quote", glyph: "❝", active: () => !!editor?.isActive("blockquote"), run: (e) => e.chain().focus().toggleBlockquote().run() },
      { key: "editor.bullets", glyph: "•", active: () => !!editor?.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
      { key: "editor.numbers", glyph: "1.", active: () => !!editor?.isActive("orderedList"), run: (e) => e.chain().focus().toggleOrderedList().run() },
      { key: "editor.todo", glyph: "☐", active: () => !!editor?.isActive("taskList"), run: (e) => e.chain().focus().toggleTaskList().run() },
      { key: "editor.link", glyph: "↗", active: () => !!editor?.isActive("link"), run: (e) => toggleLink(e) },
    ],
  ];

  function toggleLink(e: Editor): void {
    if (e.isActive("link")) {
      e.chain().focus().unsetLink().run();
      return;
    }
    const href = prompt(t("editor.linkPrompt"), "https://");
    if (href && /^https?:\/\//.test(href)) e.chain().focus().extendMarkRange("link").setLink({ href }).run();
  }

  onMount(() => {
    if (!host) return;
    editor = new Editor({
      element: host,
      extensions: [
        StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true } }),
        TaskList,
        TaskItem.configure({
          nested: true,
          a11y: { checkboxLabel: (node) => rt.i18n.t("editor.checklistItem", { title: node.textContent }) },
        }),
        Placeholder.configure({ placeholder: t("editor.placeholder") }),
        slash.extension(),
      ],
      content: html,
      editorProps: {
        attributes: { class: "note-body", "aria-label": t("focus.notes"), "aria-multiline": "true", role: "textbox" },
      },
      onTransaction: () => (tick += 1),
      onUpdate: ({ editor: e }) => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => onchange(e.getHTML()), 400);
      },
      onBlur: ({ editor: e }) => {
        clearTimeout(saveTimer);
        onchange(e.getHTML());
      },
    });
  });

  onDestroy(() => {
    if (editor) {
      clearTimeout(saveTimer);
      onchange(editor.getHTML());
      editor.destroy();
    }
  });
</script>

<div class="rounded-md border border-seam bg-slate">
  <div
    role="toolbar"
    aria-label={t("editor.toolbar")}
    {...{ focusgroup: "toolbar wrap" }}
    use:RovingToolbar.attach
    class="flex flex-wrap items-center gap-1 border-b border-seam p-1"
  >
    {#each tools as group, g (g)}
      {#if g > 0}<span role="separator" aria-orientation="vertical" class="mx-1 h-5 w-px border-l border-seam"></span>{/if}
      <div role="group" class="flex gap-0.5">
        {#each group as tool (tool.key)}
          {@const pressed = (void tick, tool.active())}
          <button
            type="button"
            aria-label={t(tool.key)}
            title={t(tool.key)}
            aria-pressed={pressed}
            onclick={() => editor && tool.run(editor)}
            class={[
              "min-h-7 min-w-7 rounded-sm px-1.5 text-sm text-ash hover:bg-raised hover:text-bone aria-pressed:bg-raised aria-pressed:text-plumb",
              tool.key === "editor.bold" && "font-bold",
              tool.key === "editor.italic" && "italic",
              tool.key === "editor.strike" && "line-through",
            ]}
          >
            <span aria-hidden="true">{tool.glyph}</span>
          </button>
        {/each}
      </div>
    {/each}
  </div>
  <div bind:this={host} class="min-h-40 px-4 py-3"></div>
</div>
<SlashMenuView menu={slash} />

<style>
  :global(.note-body) {
    outline: none;
    min-height: 9rem;
    line-height: 1.6;
  }
  :global(.note-body p.is-editor-empty:first-child::before) {
    content: attr(data-placeholder);
    float: inline-start;
    block-size: 0;
    color: var(--color-dim);
    pointer-events: none;
  }
  :global(.note-body :is(h1, h2, h3)) {
    line-height: 1.25;
    margin: 1rem 0 0.25rem;
  }
  :global(.note-body h1) {
    font-size: var(--text-2xl);
  }
  :global(.note-body h2) {
    font-size: var(--text-xl);
  }
  :global(.note-body h3) {
    font-size: var(--text-lg);
  }
  :global(.note-body hr) {
    border: 0;
    border-block-start: 1px solid var(--color-seam);
    margin: 1rem 0;
  }
  :global(.note-body hr.ProseMirror-selectednode) {
    border-color: var(--color-plumb);
  }
  :global(.note-body pre) {
    background: var(--color-raised);
    border-radius: var(--radius-md);
    padding: 0.625rem 0.75rem;
    overflow-x: auto;
  }
  :global(.note-body pre code) {
    background: none;
    padding: 0;
  }
  :global(.note-body ul[data-type="taskList"]) {
    list-style: none;
    padding-left: 0.125rem;
  }
  :global(.note-body ul[data-type="taskList"] > li) {
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
  }
  :global(.note-body ul[data-type="taskList"] > li > label) {
    flex-shrink: 0;
    translate: 0 0.15em;
  }
  :global(.note-body ul[data-type="taskList"] > li > div) {
    flex: 1;
  }
  :global(.note-body ul[data-type="taskList"] > li[data-checked="true"] > div) {
    color: var(--color-dim);
    text-decoration: line-through;
  }
  :global(.note-body p) {
    margin: 0.375rem 0;
  }
  :global(.note-body ul) {
    list-style: disc;
    padding-left: 1.25rem;
  }
  :global(.note-body ol) {
    list-style: decimal;
    padding-left: 1.25rem;
  }
  :global(.note-body blockquote) {
    border-left: 2px solid var(--color-seam);
    padding-left: 0.75rem;
    color: var(--color-ash);
  }
  :global(.note-body code) {
    background: var(--color-raised);
    border-radius: 3px;
    padding: 0.05rem 0.3rem;
    font-size: 0.875em;
  }
  :global(.note-body a) {
    color: var(--color-plumb);
    text-decoration: underline;
  }
</style>
