<script lang="ts">
  import type { Quest } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { QuestColors } from "./QuestColors.ts";

  const { quest, size = "sm" }: { quest: Quest | undefined; size?: "sm" | "lg" } = $props();
  const rt = RuntimeContext.get();
  const color = $derived(quest?.color.value ?? QuestColors.NEUTRAL);
</script>

<!-- Quiet label: the quest colour lives in the icon only, the name stays in the text colour. -->
<span class={["inline-flex max-w-full min-w-0 items-center gap-1.5", size === "lg" ? "text-sm text-ash" : "text-xs text-dim"]}>
  {#if quest}
    <span aria-hidden="true" class="shrink-0 leading-none" style:color={color}>{quest.icon}</span>
    <span class="truncate">{quest.title}</span>
  {:else}
    <span class="truncate">{rt.i18n.t("task.noQuest")}</span>
  {/if}
</span>
