<script lang="ts">
  import type { Quest } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { QuestColors } from "./QuestColors.ts";

  const { quest, size = "sm" }: { quest: Quest | undefined; size?: "sm" | "lg" } = $props();
  const rt = RuntimeContext.get();
  const color = $derived(quest?.color.value ?? QuestColors.NEUTRAL);
</script>

<span
  class={[
    "inline-flex max-w-full items-center gap-1.5 rounded-sm border",
    size === "lg" ? "px-3 py-1 text-base" : "px-1.5 py-0.5 text-xs",
  ]}
  style:border-color={`color-mix(in oklab, ${color} 45%, transparent)`}
  style:background={`color-mix(in oklab, ${color} 14%, transparent)`}
  style:color={quest ? `color-mix(in oklab, ${color} 70%, var(--color-bone))` : "var(--color-ash)"}
>
  {#if quest}
    <span aria-hidden="true">{quest.icon}</span>
    <span class="truncate">{quest.title}</span>
  {:else}
    <span class="truncate">{rt.i18n.t("task.noQuest")}</span>
  {/if}
</span>
