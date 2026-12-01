<script lang="ts">
  import { TopLayer } from "./TopLayer.ts";
  import { RuntimeContext } from "#lib/runtime/context.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  let dialog = $state<HTMLDialogElement>();
  let since = $state(0);
  let dismissedFor: string | null = null;

  $effect(() => {
    const prompt = rt.live(() => rt.ws.tracking.shouldPromptIdle(rt.lastActivity));
    const running = rt.ws.tracking.tracker.running();
    if (prompt && running && dismissedFor !== running.id && !dialog?.open) {
      since = Math.max(running.startedAt, rt.lastActivity);
      dialog?.showModal();
    }
  });

  function keep(): void {
    dismissedFor = rt.ws.tracking.tracker.running()?.id ?? null;
    rt.markActivity();
    if (dialog) void TopLayer.close(dialog);
  }

  function trim(): void {
    rt.ws.tracking.tracker.trimRunningTo(since);
    if (dialog) void TopLayer.close(dialog);
  }
</script>

<dialog
  bind:this={dialog}
  use:TopLayer.attach
  aria-labelledby="idle-title"
  class="m-auto w-[min(26rem,calc(100vw-2rem))] flex-col gap-4 rounded-md border border-seam bg-raised p-6 text-bone"
>
  <h1 id="idle-title" class="text-xl">{t("focus.idle.title")}</h1>
  <p class="text-ash">{t("focus.idle.body", { time: rt.i18n.time(since) })}</p>
  <div class="flex flex-wrap justify-end gap-2">
    <button type="button" onclick={trim} class="rounded-md border border-seam px-4 py-2 text-sm hover:bg-seam">
      {t("focus.idle.trim")}
    </button>
    <!-- svelte-ignore a11y_autofocus -->
    <button type="button" autofocus onclick={keep} class="rounded-md bg-plumb px-4 py-2 text-sm font-medium text-ink">
      {t("focus.idle.keep")}
    </button>
  </div>
</dialog>
