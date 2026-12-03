<script lang="ts">
  import { ViewMotion } from "#lib/motion/ViewMotion.ts";
  import { RuntimeContext } from "#lib/runtime/context.ts";

  /** ‹ Today › – paging slides the element marked `week-motion` in the paging direction. */
  const {
    shift,
    reset,
    resetLabel,
  }: { shift: (by: number) => void; reset: () => void; resetLabel: string } = $props();
  const t = RuntimeContext.get().i18n.t.bind(RuntimeContext.get().i18n);
</script>

<div class="flex items-center rounded-md border border-seam">
  <button type="button" onclick={() => ViewMotion.shift(-1, () => shift(-1))} class="px-3 py-1.5 text-ash hover:text-bone" aria-label={t("plan.previous")} title={t("plan.previous")}>‹</button>
  <button type="button" onclick={reset} class="border-x border-seam px-3 py-1.5 text-sm text-ash hover:text-bone">{resetLabel}</button>
  <button type="button" onclick={() => ViewMotion.shift(1, () => shift(1))} class="px-3 py-1.5 text-ash hover:text-bone" aria-label={t("plan.next")} title={t("plan.next")}>›</button>
</div>
