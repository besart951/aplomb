<script lang="ts">
  import { TopLayer } from "./TopLayer.ts";
  import { goto } from "$app/navigation";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { PaletteKind, PaletteSearch, type PaletteItem } from "#lib/views/PaletteSearch.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const search = new PaletteSearch(rt.ws, rt.i18n);

  let dialog = $state<HTMLDialogElement>();
  let query = $state("");
  let active = $state(0);
  const results = $derived(rt.read(() => search.search(query)));

  export function open(): void {
    query = "";
    active = 0;
    dialog?.showModal();
  }

  function choose(item: PaletteItem | undefined): void {
    if (!item) return;
    if (dialog) void TopLayer.close(dialog);
    if (item.kind === PaletteKind.Undo) {
      rt.undo();
      return;
    }
    if (item.kind === PaletteKind.Create) {
      rt.ws.tasks.add({ title: query, questId: null, destination: { kind: "day", day: rt.today }, position: "bottom" });
      return;
    }
    if (item.href) void goto(item.href);
  }

  function onkeydown(event: KeyboardEvent): void {
    if (event.isComposing) return;
    if (event.key === "ArrowDown") active = Math.min(results.length - 1, active + 1);
    else if (event.key === "ArrowUp") active = Math.max(0, active - 1);
    else if (event.key === "Enter") choose(results[active]);
    else return;
    event.preventDefault();
  }
</script>

<dialog
  bind:this={dialog}
  use:TopLayer.attach
  closedby="any"
  aria-labelledby="palette-title"
  class="m-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] flex-col rounded-md border border-seam bg-raised p-0 text-bone shadow-2xl"
>
  <h1 id="palette-title" class="sr-only">{t("palette.title")}</h1>
  <!-- svelte-ignore a11y_autofocus -->
  <input
    bind:value={query}
    oninput={() => (active = 0)}
    {onkeydown}
    autofocus
    role="combobox"
    aria-expanded="true"
    aria-controls="palette-results"
    aria-activedescendant={results[active] ? `pal-${active}` : undefined}
    aria-autocomplete="list"
    placeholder={t("nav.search")}
    class="w-full border-b border-seam bg-transparent px-4 py-3 text-base placeholder:text-dim focus:outline-none"
  />
  <ul id="palette-results" role="listbox" aria-label={t("palette.title")} class="max-h-80 overflow-y-auto p-1">
    {#each results as item, i (item.id)}
      <li
        id={`pal-${i}`}
        role="option"
        aria-selected={i === active}
        onclick={() => choose(item)}
        onkeydown={() => {}}
        onpointermove={() => (active = i)}
        class="flex cursor-pointer items-center justify-between gap-4 rounded-sm px-3 py-2 text-sm aria-selected:bg-seam"
      >
        <span class="truncate">{item.label}</span>
        <span class="shrink-0 text-xs text-dim">{item.hint}</span>
      </li>
    {:else}
      <li class="px-3 py-2 text-sm text-dim">{t("palette.empty")}</li>
    {/each}
  </ul>
</dialog>
