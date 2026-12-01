<script lang="ts">
  import { fly } from "svelte/transition";
  import { RuntimeContext } from "#lib/runtime/context.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let region = $state<HTMLElement>();
  /** Where focus was before it entered the region, to return it when the last toast closes. */
  let returnFocus: HTMLElement | null = null;

  // popover="manual": top layer, no light dismiss, stays until the last toast is gone.
  $effect(() => {
    if (!region) return;
    const open = region.matches(":popover-open");
    if (rt.toasts.toasts.length > 0 && !open) region.showPopover();
    else if (rt.toasts.toasts.length === 0 && open) region.hidePopover();
  });

  function close(id: number): void {
    const focusInside = region?.contains(document.activeElement) ?? false;
    const index = rt.toasts.toasts.findIndex((toast) => toast.id === id);
    rt.toasts.dismiss(id);
    if (!focusInside) return;
    // Move focus to the next remaining toast, or back to where the user was.
    queueMicrotask(() => {
      const buttons = region?.querySelectorAll<HTMLButtonElement>("[data-toast] button:last-child") ?? [];
      const next = buttons[Math.min(index, buttons.length - 1)];
      if (next) next.focus();
      else returnFocus?.focus();
    });
  }

  function undo(id: number, entryId: number): void {
    rt.undo(entryId);
    close(id);
  }
</script>

<section
  bind:this={region}
  popover="manual"
  aria-label={t("toast.region")}
  aria-live={rt.toasts.announcesNatively ? undefined : "polite"}
  onpointerenter={() => rt.toasts.pause()}
  onpointerleave={() => rt.toasts.resume()}
  onfocusin={(e) => {
    if (!region?.contains(e.relatedTarget as Node | null)) returnFocus = e.relatedTarget as HTMLElement | null;
    rt.toasts.pause();
  }}
  onfocusout={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) rt.toasts.resume();
  }}
  class="toast-region m-0 flex-col items-center gap-2 border-0 bg-transparent p-0"
>
  {#each rt.toasts.toasts as toast (toast.id)}
    <div
      data-toast
      in:fly={{ y: reduced ? 0 : 16, duration: reduced ? 120 : 220 }}
      out:fly={{ y: reduced ? 0 : 8, duration: reduced ? 80 : 140 }}
      class="flex max-w-[min(32rem,calc(100vw-2rem))] items-center gap-3 rounded-md border border-seam bg-slate py-2 pr-2 pl-4 text-sm text-bone shadow-[0_8px_28px_light-dark(rgb(23_25_30/0.14),rgb(0_0_0/0.45))]"
    >
      <p class="min-w-0 flex-1">{toast.message}</p>
      {#if toast.undoId !== null}
        {@const entryId = toast.undoId}
        <button type="button" onclick={() => undo(toast.id, entryId)} class="rounded-sm px-2 py-1 font-medium text-plumb hover:bg-raised">
          {t("toast.undo")}
        </button>
      {/if}
      <button
        type="button"
        onclick={() => close(toast.id)}
        class="grid size-7 place-items-center rounded-sm text-dim hover:bg-raised hover:text-bone"
        aria-label={t("toast.close")}
      >
        <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.5" /></svg>
      </button>
    </div>
  {/each}
</section>

<style>
  /* A plain fixed container inside the top layer; the per-toast fly handles motion. */
  .toast-region {
    position: fixed;
    inset: auto 0 1.25rem 0;
    width: auto;
    margin-inline: auto;
    overflow: visible;
    transition: none;
    opacity: 1;
    scale: 1;
    translate: 0 0;
  }

  .toast-region:popover-open {
    display: flex;
  }
</style>
