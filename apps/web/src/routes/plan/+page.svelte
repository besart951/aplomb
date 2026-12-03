<script lang="ts">
  import GoalChip from "#lib/goals/GoalChip.svelte";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { PlanView, PoolSort } from "#lib/views/PlanView.svelte.ts";
  import AddTask from "#lib/ui/AddTask.svelte";
  import TaskList from "#lib/ui/TaskList.svelte";
  import RecurringDialog from "#lib/ui/RecurringDialog.svelte";
  import WeekPager from "#lib/ui/WeekPager.svelte";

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
    <button type="button" onclick={() => recurring?.open()} class="rounded-md px-3 py-1.5 text-sm text-ash hover:bg-raised hover:text-bone">
      {t("plan.recurring")}
    </button>
    <WeekPager shift={(by) => view.shift(by)} reset={() => view.showToday()} resetLabel={t("plan.today")} />
  </div>
</div>

<div class="scroll-row week-motion mt-4 flex gap-3" use:view.board.attach>
  <section aria-labelledby="pool-title" class="col-scope board-column panel w-72 shrink-0 p-3">
    <div class="flex items-center justify-between gap-2">
      <h2 id="pool-title" class="flex items-baseline gap-2 text-base">{t("plan.pool")} <span class="numerals text-sm font-normal text-dim">{view.poolOpenCount}</span></h2>
      <select bind:value={view.poolSort} aria-label={t("plan.sortBy")} class="col-reveal rounded-sm border border-seam bg-slate px-1 py-0.5 text-xs text-ash">
        <option value={PoolSort.Manual}>{t("plan.sort.manual")}</option>
        <option value={PoolSort.Age}>{t("plan.sort.age")}</option>
        <option value={PoolSort.Postponed}>{t("plan.sort.postponed")}</option>
      </select>
    </div>
    <div class="my-3"><AddTask placeholder={t("task.addTask")} destination={{ kind: "pool" }} positions={false} /></div>
    <TaskList zone={PlanView.POOL_ZONE} order={0} tasks={view.pool} label={t("plan.pool")} showAge compact />
    <p class="col-reveal mt-3 text-xs text-dim">{t("plan.poolHint")}</p>
  </section>

  {#each view.days as day, i (day.date.toString())}
    {@const today = day.date.equals(rt.today)}
    {@const goals = rt.dailyGoals.on(day.date)}
    <section
      aria-labelledby={`day-${day.date.toString()}`}
      class={["col-scope board-column panel day-column w-64 shrink-0 p-3", today && "is-today", view.isPast(day.date) && "is-past"]}
    >
      <h2 id={`day-${day.date.toString()}`} class="flex items-baseline gap-2 text-base">
        <span>{rt.i18n.weekdayShort(day.date)}</span>
        <span class={["numerals font-normal", today ? "text-plumb" : "text-dim"]}>{day.date.day}</span>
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

<style>
  /* Days recede unless they are today; past days fade further. Today is marked by its date colour and a border tint. */
  .day-column {
    background: transparent;
    border-color: transparent;
    --surface: var(--color-ink);
  }

  .day-column.is-today {
    --surface: var(--color-slate);
    background: var(--color-slate);
    border-color: color-mix(in oklab, var(--color-plumb) 30%, var(--color-seam));
  }

  .day-column.is-past {
    opacity: 0.55;
    transition: opacity var(--duration-base) ease;

    &:is(:hover, :focus-within) {
      opacity: 1;
    }
  }
</style>
