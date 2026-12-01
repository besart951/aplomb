<script lang="ts">
  import type { Snippet } from "svelte";
  import { onNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import NavBar from "./NavBar.svelte";
  import CommandPalette from "./CommandPalette.svelte";
  import HelpMenu from "./HelpMenu.svelte";
  import IdlePrompt from "./IdlePrompt.svelte";
  import Announcer from "./Announcer.svelte";
  import UpdateBanner from "./UpdateBanner.svelte";
  import ToastRegion from "./ToastRegion.svelte";
  import ShortcutsDialog from "./ShortcutsDialog.svelte";

  const { runtime, children }: { runtime: AppRuntime; children: Snippet } = $props();
  // svelte-ignore state_referenced_locally
  RuntimeContext.provide(runtime);

  let palette = $state<CommandPalette>();
  let shortcuts = $state<ShortcutsDialog>();
  const focusMode = $derived(page.route.id?.startsWith("/focus") ?? false);

  $effect(() => {
    document.documentElement.lang = runtime.i18n.locale;
  });

  /** Page changes cross-fade with the View Transitions API (skipped for reduced motion). */
  onNavigate((navigation) => {
    const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => unknown };
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return new Promise<void>((resolve) => {
      doc.startViewTransition?.(async () => {
        resolve();
        await navigation.complete;
      });
    });
  });

  const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && !!target.closest("input, textarea, select, [contenteditable=true]");

  function keys(event: KeyboardEvent): void {
    const mod = event.metaKey || event.ctrlKey;
    if (mod && event.key.toLowerCase() === "k") {
      event.preventDefault();
      palette?.open();
    } else if (mod && !event.shiftKey && event.key.toLowerCase() === "z" && !isTyping(event.target)) {
      event.preventDefault();
      runtime.undo();
    } else if (event.key === "?" && !mod && !isTyping(event.target) && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      shortcuts?.open();
    }
  }
</script>

<svelte:window onkeydown={keys} />

{#if !focusMode}
  <NavBar onsearch={() => palette?.open()} />
{/if}

<main id="main" class={focusMode ? "" : "mx-auto w-full max-w-[1400px] px-(--page-gutter) pb-24 pt-6"}>
  {@render children()}
</main>

<CommandPalette bind:this={palette} />
{#if !focusMode}
  <HelpMenu onshortcuts={() => shortcuts?.open()} />
{/if}
<IdlePrompt />
<Announcer />
<UpdateBanner />
<ToastRegion />
<ShortcutsDialog bind:this={shortcuts} />
