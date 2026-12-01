<script lang="ts">
  import type { Snippet } from "svelte";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { TopLayer } from "./TopLayer.ts";

  const {
    title,
    children,
    wide = false,
    onclose,
  }: { title: string; children: Snippet; wide?: boolean; onclose?: () => void } = $props();
  const rt = RuntimeContext.get();
  let dialog = $state<HTMLDialogElement>();
  const id = $props.id();

  export function open(): void {
    dialog?.showModal();
  }

  export function close(): void {
    if (dialog) void TopLayer.close(dialog);
  }
</script>

<dialog
  bind:this={dialog}
  use:TopLayer.attach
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
    <form method="dialog" onsubmit={(e) => { e.preventDefault(); close(); }}>
      <button class="grid size-8 place-items-center rounded-sm text-ash hover:bg-seam hover:text-bone" aria-label={rt.i18n.t("common.close")}>
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.5" /></svg>
      </button>
    </form>
  </div>
  {@render children()}
</dialog>
