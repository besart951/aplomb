<script lang="ts">
  import { Editor } from "@tiptap/core";
  import StarterKit from "@tiptap/starter-kit";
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

  interface Tool {
    readonly key: MessageKey;
    readonly glyph: string;
    readonly active: () => boolean;
    readonly run: (e: Editor) => void;
  }

  const tools: readonly (readonly Tool[])[] = [
    [
      { key: "editor.paragraph", glyph: "¶", active: () => !!editor?.isActive("paragraph"), run: (e) => e.chain().focus().setParagraph().run() },
      { key: "editor.heading", glyph: "H", active: () => !!editor?.isActive("heading", { level: 3 }), run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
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
      extensions: [StarterKit.configure({ heading: { levels: [3] }, link: { openOnClick: false, autolink: true } })],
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

<style>
  :global(.note-body) {
    outline: none;
    min-height: 9rem;
    line-height: 1.6;
  }
  :global(.note-body:empty::before) {
    color: var(--color-dim);
  }
  :global(.note-body h3) {
    font-size: var(--text-lg);
    margin: 0.75rem 0 0.25rem;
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
