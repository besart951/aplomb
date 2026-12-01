<script lang="ts">
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { SlashMenu } from "./SlashMenu.svelte.ts";

  const { menu }: { menu: SlashMenu } = $props();
  const rt = RuntimeContext.get();
  let popover = $state<HTMLDivElement>();

  $effect(() => {
    const el = popover;
    if (!el) return;
    const visible = menu.open && menu.items.length > 0;
    if (visible && !el.matches(":popover-open")) el.showPopover();
    if (!visible && el.matches(":popover-open")) el.hidePopover();
  });

  $effect(() => {
    void menu.active;
    popover?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  });
</script>

<!-- Zero-size anchor at the caret; the menu is anchored to it with CSS anchor positioning. -->
<span
  class="slash-anchor"
  aria-hidden="true"
  style:left="{menu.caret.x}px"
  style:top="{menu.caret.y}px"
  style:height="{menu.caret.height}px"
></span>
<div
  bind:this={popover}
  popover="manual"
  class="slash-menu m-0 rounded-md border border-seam bg-raised p-1 text-sm text-bone shadow-xl"
  style:--caret-x="{menu.caret.x}px"
  style:--caret-y="{menu.caret.y + menu.caret.height}px"
>
  <div id={SlashMenu.LIST_ID} role="listbox" aria-label={rt.i18n.t("slash.label")}>
    {#each menu.items as command, i (command.id)}
      <!-- Focus stays in the editor (aria-activedescendant), which handles the keys; options are only clicked. -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div
        id={SlashMenu.optionId(i)}
        role="option"
        tabindex="-1"
        aria-selected={i === menu.active}
        onpointerdown={(e) => e.preventDefault()}
        onpointermove={() => (menu.active = i)}
        onclick={() => menu.choose(i)}
        class="flex cursor-pointer items-center gap-3 rounded-sm px-2 py-1.5 aria-selected:bg-seam"
      >
        <span class="grid size-7 shrink-0 place-items-center rounded-sm border border-seam bg-slate text-xs text-ash" aria-hidden="true">{command.glyph}</span>
        <span class="flex-1">{rt.i18n.t(command.label)}</span>
        {#if command.markdown}
          <kbd class="font-sans text-xs text-dim" aria-hidden="true">{command.markdown}</kbd>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .slash-anchor {
    position: fixed;
    inline-size: 0;
    anchor-name: --slash-caret;
    pointer-events: none;
  }

  .slash-menu {
    position-anchor: --slash-caret;
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
    inset: auto;
    margin-block: 0.25rem;
    inline-size: 16rem;
    max-block-size: min(20rem, 45dvh);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  /* Without anchor positioning: below the caret, kept inside the viewport. */
  @supports not (position-area: block-end) {
    .slash-menu {
      position: fixed;
      inset-block-start: var(--caret-y);
      inset-inline-start: min(var(--caret-x), calc(100vw - 17rem));
    }
  }

  @media (forced-colors: active) {
    [aria-selected="true"] {
      outline: 2px solid Highlight;
    }
  }
</style>
