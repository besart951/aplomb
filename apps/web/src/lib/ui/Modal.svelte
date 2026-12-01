<script lang="ts">
  import type { Snippet } from "svelte";

  const {
    title,
    children,
    wide = false,
    onclose,
  }: { title: string; children: Snippet; wide?: boolean; onclose?: () => void } = $props();
  let dialog = $state<HTMLDialogElement>();
  const id = $props.id();

  export function open(): void {
    dialog?.showModal();
  }

  export function close(): void {
    dialog?.close();
  }
</script>

<dialog
  bind:this={dialog}
  closedby="any"
  aria-labelledby={`${id}-title`}
  {onclose}
  class={[
    "m-auto max-h-[85dvh] flex-col gap-4 overflow-y-auto rounded-md border border-seam bg-raised p-6 text-bone",
    wide ? "w-[min(40rem,calc(100vw-2rem))]" : "w-[min(28rem,calc(100vw-2rem))]",
  ]}
>
  <div class="flex items-start justify-between gap-4">
    <h1 id={`${id}-title`} class="text-xl">{title}</h1>
    <form method="dialog">
      <button class="grid size-8 place-items-center rounded-sm text-ash hover:bg-seam hover:text-bone" aria-label="Close">
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.5" /></svg>
      </button>
    </form>
  </div>
  {@render children()}
</dialog>
