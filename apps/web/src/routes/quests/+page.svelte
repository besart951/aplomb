<script lang="ts">
  import { DayVerdict, UndoLabel, type QuestCard } from "@aplomb/core";
  import GoalChip from "#lib/goals/GoalChip.svelte";
  import { VerdictView } from "#lib/goals/VerdictView.ts";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { QuestsView, QuestTab } from "#lib/views/QuestsView.svelte.ts";
  import QuestForm from "#lib/ui/QuestForm.svelte";
  import Sparkline from "#lib/ui/Sparkline.svelte";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const view = new QuestsView(rt);
  let form = $state<QuestForm>();
  let limitMessage = $state("");

  function newQuest(): void {
    const limit = rt.ws.settings.current().maxActiveQuests;
    limitMessage = view.active.length >= limit ? t("quests.limit", { limit }) : "";
    if (!limitMessage) form?.create();
  }
</script>

<svelte:head><title>{t("quests.title")} · Aplomb</title></svelte:head>

<div class="flex flex-wrap items-center justify-between gap-4">
  <h1 class="text-2xl">{t("quests.title")}</h1>
  <button type="button" onclick={newQuest} class="rounded-md bg-plumb px-4 py-2 text-sm font-medium text-ink hover:bg-plumb-deep">
    + {t("quests.new")}
  </button>
</div>
<p role="alert" class="mt-2 min-h-5 text-sm text-alert">{limitMessage}</p>

<dl class="mt-2 grid gap-px overflow-hidden rounded-md bg-seam sm:grid-cols-3">
  <div class="bg-ink p-4">
    <dt class="text-sm text-ash">{t("quests.kpi.hours")}</dt>
    <dd class="numerals mt-1 text-3xl">{view.kpis.allTimeQuestTime.toHoursMinutes()}</dd>
  </div>
  <div class="bg-ink p-4">
    <dt class="text-sm text-ash">{t("quests.kpi.inProgress")}</dt>
    <dd class="numerals mt-1 text-3xl">{view.kpis.inProgress}</dd>
  </div>
  <div class="bg-ink p-4">
    <dt class="text-sm text-ash">{t("quests.kpi.completed")}</dt>
    <dd class="numerals mt-1 text-3xl">{view.kpis.completed}</dd>
  </div>
</dl>

<div role="tablist" aria-label={t("quests.title")} class="mt-8 flex gap-1 border-b border-seam">
  {#each [QuestTab.Active, QuestTab.Completed] as tab (tab)}
    <button
      type="button"
      role="tab"
      id={`tab-${tab}`}
      aria-selected={view.tab === tab}
      aria-controls="quest-panel"
      tabindex={view.tab === tab ? 0 : -1}
      onclick={() => (view.tab = tab)}
      onkeydown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          view.tab = view.tab === QuestTab.Active ? QuestTab.Completed : QuestTab.Active;
          document.getElementById(`tab-${view.tab}`)?.focus();
        }
      }}
      class="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-ash aria-selected:border-plumb aria-selected:text-bone"
    >
      {tab === QuestTab.Active
        ? t("quests.active", { count: view.active.length })
        : t("quests.completed", { count: view.completed.length })}
    </button>
  {/each}
</div>

{#snippet card(c: QuestCard, sortable: boolean)}
  {@const color = c.quest.color.value}
  {@const today = c.quest.isActive() ? rt.dailyGoals.status(c.quest.id, rt.today) : null}
  <li
    data-item={c.quest.id}
    data-label={c.quest.title}
    data-goal={today ? VerdictView.attribute(today.verdict) : undefined}
    class="hover-scope goal-surface rounded-md border border-seam bg-slate p-4 transition-[border-color,box-shadow,translate] duration-200 hover:border-dim hover:shadow-[0_6px_20px_light-dark(rgb(23_25_30/0.08),rgb(0_0_0/0.3))] motion-safe:hover:-translate-y-px"
    style:border-top-color={color}
  >
    <div class="flex items-start gap-3">
      {#if sortable}
        <button type="button" data-handle class="hover-reveal cursor-grab touch-none px-0.5 text-dim select-none hover:text-bone" aria-label={t("quests.reorder", { title: c.quest.title })}>⋮⋮</button>
      {/if}
      <span class="grid size-10 shrink-0 place-items-center rounded-md text-xl" style:background={`color-mix(in oklab, ${color} 20%, transparent)`} style:color={color} aria-hidden="true">{c.quest.icon}</span>
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-lg">{c.quest.title}</h2>
        {#if c.quest.milestone}<p class="text-sm text-ash">{c.quest.milestone}</p>{/if}
        {#if c.quest.why}<p class="mt-1 text-sm text-dim">{c.quest.why}</p>{/if}
      </div>
      <button type="button" onclick={() => form?.edit(c.quest)} class="hover-reveal rounded-sm px-2 py-1 text-sm text-ash hover:bg-raised hover:text-bone">{t("quests.edit")}</button>
    </div>
    <div class="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
      <div>
        <p class="text-xs text-ash">{t("quests.thisWeek")}</p>
        <p class="numerals text-xl">{c.thisWeek.toHoursMinutes()} <span class="text-sm text-dim">/ {c.target.toHoursMinutes()}</span></p>
      </div>
      {#if today && today.verdict !== DayVerdict.None}
        <div>
          <p class="text-xs text-ash">{t("quests.today")}</p>
          <p class="mt-1"><GoalChip status={today} name={c.quest.title} /></p>
        </div>
      {/if}
      <div>
        <p class="text-xs text-ash">{t("quests.total")}</p>
        <p class="numerals text-xl">{c.total.toHoursMinutes()}</p>
      </div>
      <div class="min-w-24 flex-1">
        <Sparkline values={c.trend} {color} label={`${c.quest.title}: ${c.trend.map((h) => h.toFixed(1)).join(", ")} h`} />
      </div>
    </div>
    <div class="mt-3 flex justify-end">
      {#if c.quest.isActive()}
        <button type="button" onclick={() => rt.perform(UndoLabel.QuestCompleted, c.quest.title, () => rt.ws.quests.complete(c.quest.id))} class="hover-reveal text-sm text-ash hover:text-bone">{t("quests.complete")}</button>
      {:else}
        <button
          type="button"
          onclick={() => {
            const r = rt.ws.quests.reopen(c.quest.id);
            if (!r.ok) limitMessage = t("quests.limit", { limit: rt.ws.settings.current().maxActiveQuests });
          }}
          class="text-sm text-ash hover:text-bone">{t("quests.reopen")}</button
        >
      {/if}
    </div>
  </li>
{/snippet}

<div id="quest-panel" role="tabpanel" aria-labelledby={`tab-${view.tab}`} class="mt-6" use:view.board.attach>
  {#if view.tab === QuestTab.Active}
    {#if view.active.length === 0}
      <p class="text-ash">{t("quests.emptyActive")}</p>
    {/if}
    <ul data-zone="quests" class="flex flex-col gap-3">
      {#each view.active as c (c.quest.id)}{@render card(c, true)}{/each}
    </ul>
  {:else}
    <ul class="flex flex-col gap-3">
      {#each view.completed as c (c.quest.id)}{@render card(c, false)}{/each}
    </ul>
  {/if}
</div>

<QuestForm bind:this={form} />
