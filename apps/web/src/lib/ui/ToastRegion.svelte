<script lang="ts">
  import { fly } from "svelte/transition";
  import { RuntimeContext } from "#lib/runtime/context.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
</script>

<section
  aria-label={t("toast.region")}
  aria-live="polite"
  onpointerenter={() => rt.toasts.pause()}
  onpointerleave={() => rt.toasts.resume()}
  onfocusin={() => rt.toasts.pause()}
  onfocusout={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) rt.toasts.resume();
  }}
  class="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex flex-col items-center gap-2 px-4"
>
  {#each rt.toasts.toasts as toast (toast.id)}
    <div
      in:fly={{ y: reduced ? 0 : 16, duration: reduced ? 120 : 220 }}
      out:fly={{ y: reduced ? 0 : 8, duration: reduced ? 80 : 140 }}
      class="pointer-events-auto flex max-w-[min(32rem,100%)] items-center gap-3 rounded-md border border-seam bg-slate py-2 pr-2 pl-4 text-sm shadow-[0_8px_28px_light-dark(rgb(23_25_30/0.14),rgb(0_0_0/0.45))]"
    >
      <p class="min-w-0 flex-1">{toast.message}</p>
      {#if toast.undoId !== null}
        <button
          type="button"
          onclick={() => {
            rt.undo(toast.undoId ?? undefined);
            rt.toasts.dismiss(toast.id);
          }}
          class="rounded-sm px-2 py-1 font-medium text-plumb hover:bg-raised"
        >
          {t("toast.undo")}
        </button>
      {/if}
      <button
        type="button"
        onclick={() => rt.toasts.dismiss(toast.id)}
        class="grid size-7 place-items-center rounded-sm text-dim hover:bg-raised hover:text-bone"
        aria-label={t("toast.close")}
      >
        <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.5" /></svg>
      </button>
    </div>
  {/each}
</section>
