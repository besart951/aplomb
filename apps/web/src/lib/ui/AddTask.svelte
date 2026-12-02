<script lang="ts">
  import { InsertPosition, type Destination } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";

  const {
    placeholder,
    destination,
    questId = null,
    positions = true,
  }: { placeholder: string; destination: Destination; questId?: string | null; positions?: boolean } = $props();

  const rt = RuntimeContext.get();
  let title = $state("");
  let input = $state<HTMLInputElement>();

  function add(position: InsertPosition): void {
    const result = rt.ws.tasks.add({ title, questId, destination, position });
    if (result.ok) title = "";
    input?.focus();
  }

  /** IME-safe Enter: never submit while a composition is in progress. */
  function onkeydown(event: KeyboardEvent): void {
    if (event.key !== "Enter" || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    add(event.shiftKey ? InsertPosition.Top : InsertPosition.Bottom);
  }
</script>

<div class="hover-scope group flex items-center gap-1 rounded-md border border-seam bg-slate focus-within:border-dim">
  <input
    bind:this={input}
    bind:value={title}
    {onkeydown}
    {placeholder}
    aria-label={placeholder}
    enterkeyhint="done"
    class="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm placeholder:text-dim focus:outline-none"
  />
  {#if positions}
    <button
      type="button"
      onclick={() => add(InsertPosition.Top)}
      class="hover-reveal rounded-sm px-2 py-1 text-xs text-ash hover:bg-raised hover:text-bone"
      aria-label={rt.i18n.t("task.addTop")}
    >
      + {rt.i18n.t("task.addTop")}
    </button>
  {/if}
  <button
    type="button"
    onclick={() => add(InsertPosition.Bottom)}
    class="hover-reveal mr-1 rounded-sm px-2 py-1 text-xs text-ash hover:bg-raised hover:text-bone"
    aria-label={rt.i18n.t("task.addBottom")}
  >
    + {positions ? rt.i18n.t("task.addBottom") : ""}
  </button>
</div>
