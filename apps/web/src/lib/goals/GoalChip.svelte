<script lang="ts">
  import type { DailyGoalStatus } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { VerdictView } from "./VerdictView.ts";

  const {
    status,
    color,
    name = "",
    iconOnly = false,
  }: { status: DailyGoalStatus; color?: string; name?: string; iconOnly?: boolean } = $props();
  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const progress = $derived(
    t("goal.progress", { tracked: status.tracked.toHoursMinutes(), minimum: status.minimum.toHoursMinutes() }),
  );
  const description = $derived(`${name ? `${name}: ` : ""}${t(VerdictView.label(status.verdict))}, ${progress}`);
</script>

<span
  class={[
    "numerals inline-flex items-center gap-1.5 text-xs",
    iconOnly ? "goal-mark px-0.5" : "goal-chip rounded-full border px-2 py-0.5",
  ]}
  data-goal={VerdictView.attribute(status.verdict)}
  title={description}
>
  {#if color}<span class="size-1.5 shrink-0 rounded-full" style:background={color} aria-hidden="true"></span>{/if}
  <span class="goal-icon" aria-hidden="true">{VerdictView.icon(status.verdict)}</span>
  {#if !iconOnly}<span aria-hidden="true">{status.tracked.toHoursMinutes()} / {status.minimum.toHoursMinutes()}</span>{/if}
  <span class="sr-only">{description}</span>
</span>
