<script lang="ts">
  import { RuntimeContext } from "#lib/runtime/context.ts";

  const rt = RuntimeContext.get();
</script>

{#if rt.updater.ready}
  <div role="status" class="fixed bottom-5 left-5 z-30 flex items-center gap-3 overlay-surface rounded-md px-4 py-2 text-sm">
    {rt.i18n.t("update.ready", { version: rt.updater.ready })}
    <button type="button" onclick={() => rt.updater.restart()} class="rounded-sm bg-plumb px-3 py-1 font-medium text-ink">
      {rt.i18n.t("update.restart")}
    </button>
  </div>
{/if}
