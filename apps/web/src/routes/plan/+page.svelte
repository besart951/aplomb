<script lang="ts">
  import GoalChip from "#lib/goals/GoalChip.svelte";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { PlanView, PoolSort } from "#lib/views/PlanView.svelte.ts";
  import AddTask from "#lib/ui/AddTask.svelte";
  import TaskList from "#lib/ui/TaskList.svelte";
  import RecurringDialog from "#lib/ui/RecurringDialog.svelte";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const view = new PlanView(rt);
  let recurring = $state<RecurringDialog>();
</script>

<svelte:head><title>{t("nav.plan")} · Aplomb</title></svelte:head>

<div class="flex flex-wrap items-center justify-between gap-4">
  <div class="flex items-baseline gap-4">
    <h1 class="text-2xl">{t("plan.title")}</h1>
    <p class="text-ash">{rt.i18n.monthYear(view.start.plusDays(1))}</p>
  </div>
  <div class="flex items-center gap-2">
    <button type="button" onclick={() => recurring?.open()} class="rounded-md border border-seam px-3 py-1.5 text-sm text-ash hover:text-bone">
      {t("plan.recurring")}
    </button>
    <div class="flex items-center rounded-md border border-seam">
      <button type="button" onclick={() => view.shift(-1)} class="px-3 py-1.5 text-ash hover:text-bone" aria-label={t("plan.previous")} title={t("plan.previous")}>‹</button>
      <button type="button" onclick={() => view.showToday()} class="border-x border-seam px-3 py-1.5 text-sm hover:text-plumb">{t("plan.today")}</button>
      <button type="button" onclick={() => view.shift(1)} class="px-3 py-1.5 text-ash hover:text-bone" aria-label={t("plan.next")} title={t("plan.next")}>›</button>
    </div>
  </div>
</div>

<div class="scroll-row mt-4 flex gap-3" use:view.board.attach>
  <section aria-labelledby="pool-title" class="col-scope board-column w-72 shrink-0 rounded-md border border-dashed border-seam p-3">
    <div class="flex items-center justify-between gap-2">
      <h2 id="pool-title" class="text-lg">{t("plan.pool")} <span class="numerals text-sm text-dim">{view.poolOpenCount}</span></h2>
      <select bind:value={view.poolSort} aria-label={t("plan.sortBy")} class="col-reveal rounded-sm border border-seam bg-slate px-1 py-0.5 text-xs text-ash">
        <option value={PoolSort.Manual}>{t("plan.sort.manual")}</option>
        <option value={PoolSort.Age}>{t("plan.sort.age")}</option>
        <option value={PoolSort.Postponed}>{t("plan.sort.postponed")}</option>
      </select>
    </div>
    <p class="col-reveal mt-1 mb-3 text-xs text-dim">{t("plan.poolHint")}</p>
    <div class="mb-3"><AddTask placeholder={t("task.addTask")} destination={{ kind: "pool" }} positions={false} /></div>
    <TaskList zone={PlanView.POOL_ZONE} order={0} tasks={view.pool} label={t("plan.pool")} showAge compact />
  </section>

  {#each view.days as day, i (day.date.toString())}
    {@const today = day.date.equals(rt.today)}
    {@const goals = rt.dailyGoals.on(day.date)}
    <section
      aria-labelledby={`day-${day.date.toString()}`}
      class={["col-scope board-column w-64 shrink-0 rounded-md p-3", today ? "bg-slate ring-1 ring-plumb/50" : "bg-slate/60", view.isPast(day.date) && "opacity-50"]}
    >
      <h2 id={`day-${day.date.toString()}`} class="flex items-baseline gap-2 text-lg">
        <span class={today ? "text-plumb" : ""}>{rt.i18n.weekdayShort(day.date)}</span>
        <span class="numerals text-ash">{day.date.day}</span>
      </h2>
      {#if goals.length}
        <ul class="mt-2 flex flex-wrap gap-1" aria-label={t("review.daily.title")}>
          {#each goals as goal (goal.questId)}
            {@const quest = rt.ws.quests.get(goal.questId)}
            <li><GoalChip status={goal} color={quest?.color.value} name={quest?.title} /></li>
          {/each}
        </ul>
      {/if}
      <div class={["my-3", !today && "col-reveal"]}><AddTask placeholder={t("task.addTask")} destination={{ kind: "day", day: day.date }} positions={false} /></div>
      <TaskList zone={day.date.toString()} order={i + 1} tasks={day.tasks} label={rt.i18n.longDate(day.date)} compact />
    </section>
  {/each}
</div>

<RecurringDialog bind:this={recurring} />
