<script lang="ts">
  import "../app.css";
  import type { Snippet } from "svelte";
  import { AppRuntime } from "#lib/runtime/AppRuntime.svelte.ts";
  import Shell from "#lib/ui/Shell.svelte";

  const { children }: { children: Snippet } = $props();
  const booting = AppRuntime.boot();
</script>

{#await booting}
  <div class="grid min-h-dvh place-items-center" aria-busy="true">
    <img src="/favicon.svg" alt="Aplomb" width="48" height="48" class="opacity-70" />
  </div>
{:then runtime}
  <Shell {runtime}>{@render children()}</Shell>
{:catch error}
  <main class="mx-auto max-w-prose p-8">
    <h1 class="text-xl">Aplomb could not start</h1>
    <p class="mt-2 text-ash">{String(error)}</p>
  </main>
{/await}
