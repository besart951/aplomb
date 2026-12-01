<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import type { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import NavBar from "./NavBar.svelte";
  import CommandPalette from "./CommandPalette.svelte";
  import HelpMenu from "./HelpMenu.svelte";
  import IdlePrompt from "./IdlePrompt.svelte";
  import Announcer from "./Announcer.svelte";
  import UpdateBanner from "./UpdateBanner.svelte";

  const { runtime, children }: { runtime: AppRuntime; children: Snippet } = $props();
  // svelte-ignore state_referenced_locally
  RuntimeContext.provide(runtime);

  let palette = $state<CommandPalette>();
  const focusMode = $derived(page.route.id?.startsWith("/focus") ?? false);

  $effect(() => {
    document.documentElement.lang = runtime.i18n.locale;
  });

  function shortcuts(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      palette?.open();
    }
  }
</script>

<svelte:window onkeydown={shortcuts} />

{#if !focusMode}
  <NavBar onsearch={() => palette?.open()} />
{/if}

<main id="main" class={focusMode ? "" : "mx-auto w-full max-w-[1400px] px-4 pb-24 pt-6 sm:px-6"}>
  {@render children()}
</main>

<CommandPalette bind:this={palette} />
{#if !focusMode}
  <HelpMenu />
{/if}
<IdlePrompt />
<Announcer />
<UpdateBanner />
