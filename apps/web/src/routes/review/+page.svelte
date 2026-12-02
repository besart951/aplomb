<script lang="ts">
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { ReviewView } from "#lib/views/ReviewView.svelte.ts";
  import ColumnChart from "#lib/ui/ColumnChart.svelte";
  import BarList from "#lib/ui/BarList.svelte";
  import DailyGoalHistory from "#lib/goals/DailyGoalHistory.svelte";
  import { QuestColors } from "#lib/ui/QuestColors.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const view = new ReviewView(rt);
  const r = $derived(view.report);
  const split = $derived(r.questTime.plus(r.bonusTime));
  const questShare = $derived(split.isZero() ? 0 : (r.questTime.ms / split.ms) * 100);
</script>

<svelte:head><title>{t("review.title")} · Aplomb</title></svelte:head>

<div class="flex flex-wrap items-center justify-between gap-4">
  <h1 class="text-2xl">{t("review.title")}</h1>
  <div class="flex items-center gap-3">
    <span class="text-ash">{rt.i18n.shortDate(r.week.start)} – {rt.i18n.shortDate(r.week.end)}</span>
    <div class="flex items-center rounded-md border border-seam">
      <button type="button" onclick={() => view.shift(-1)} class="px-3 py-1.5 text-ash hover:text-bone" aria-label={t("plan.previous")}>‹</button>
      <button type="button" onclick={() => view.thisWeek()} class="border-x border-seam px-3 py-1.5 text-sm hover:text-plumb">{t("calendar.thisWeek")}</button>
      <button type="button" onclick={() => view.shift(1)} class="px-3 py-1.5 text-ash hover:text-bone" aria-label={t("plan.next")}>›</button>
    </div>
  </div>
</div>

<div class="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
  <section aria-labelledby="hero" class="border-l-2 border-plumb pl-6">
    <h2 id="hero" class="text-base font-normal text-ash">{t("review.questHours")}</h2>
    <p class="numerals mt-1 text-6xl font-medium tracking-tight">{r.questTime.toHoursMinutes()}</p>
    <p class="mt-2 text-ash">
      {t("review.ofTarget", { percent: rt.i18n.percent(r.targetPercent), target: r.target.toHoursMinutes() })}
    </p>
  </section>
  <dl class="grid grid-cols-2 gap-6 self-end">
    <div>
      <dt class="text-sm text-ash">{t("review.dailyAverage")}</dt>
      <dd class="numerals mt-1 text-2xl">{r.dailyAverage.toHoursMinutes()} <span class="text-sm text-dim">{t("review.perWorkday")}</span></dd>
    </div>
    <div>
      <dt class="text-sm text-ash">{t("review.focusRatio")}</dt>
      <dd class="numerals mt-1 text-2xl">{rt.i18n.percent(r.focusRatio)}</dd>
      <dd class="text-xs text-dim">{t("review.focusRatioHint")}</dd>
    </div>
  </dl>
</div>

<div class="mt-12 grid gap-10 lg:grid-cols-2">
  <section aria-labelledby="per-day">
    <h2 id="per-day" class="mb-3 text-lg">{t("review.perDay")}</h2>
    <ColumnChart
      caption={t("review.perDay")}
      columns={r.perDay.map((d) => ({
        key: d.date.toString(),
        label: rt.i18n.weekdayShort(d.date),
        value: d.questTime.hours,
        display: d.questTime.toHoursMinutes(),
        highlight: d.date.equals(rt.today),
      }))}
    />
  </section>

  <section aria-labelledby="recent">
    <div class="mb-3 flex items-baseline justify-between gap-3">
      <h2 id="recent" class="text-lg">{t("review.recent")}</h2>
      <p class="numerals text-sm text-ash">{t("review.average", { value: r.fiveWeekAverage.toHoursMinutes() })}</p>
    </div>
    <ColumnChart
      caption={t("review.recent")}
      target={r.target.hours}
      targetLabel={`${t("review.target")} ${r.target.toHoursMinutes()}`}
      columns={r.recentWeeks.map((w) => ({
        key: w.week.key(),
        label: rt.i18n.shortDate(w.week.start),
        value: w.questTime.hours,
        display: `${Math.round(w.questTime.hours)}h`,
        highlight: w.week.key() === r.week.key(),
      }))}
    />
  </section>

  <section aria-labelledby="by-quest">
    <h2 id="by-quest" class="mb-4 text-lg">{t("review.byQuest")}</h2>
    <BarList
      caption={t("review.byQuest")}
      empty={t("review.nothing")}
      rows={r.perQuest.map((q) => ({
        key: q.quest.id,
        label: q.quest.title,
        icon: q.quest.icon,
        color: q.quest.color.value,
        value: q.time.hours,
        display: `${q.time.toHoursMinutes()} / ${q.target.toHoursMinutes()}`,
      }))}
    />
  </section>

  <section aria-labelledby="split">
    <h2 id="split" class="mb-4 text-lg">{t("review.split")}</h2>
    <div class="flex h-4 w-full gap-[2px] overflow-hidden rounded-[4px]" role="img" aria-label={`${t("section.questWork")} ${r.questTime.toHoursMinutes()}, ${t("section.bonus")} ${r.bonusTime.toHoursMinutes()}`}>
      {#if !r.questTime.isZero()}<span class="h-full bg-plumb" style:width={`${questShare}%`}></span>{/if}
      {#if !r.bonusTime.isZero()}<span class="h-full flex-1" style:background={QuestColors.NEUTRAL}></span>{/if}
      {#if split.isZero()}<span class="h-full flex-1 bg-seam"></span>{/if}
    </div>
    <ul class="mt-3 flex gap-6 text-sm">
      <li class="flex items-center gap-2"><span class="size-2.5 rounded-sm bg-plumb" aria-hidden="true"></span>{t("section.questWork")} <span class="numerals text-ash">{r.questTime.toHoursMinutes()}</span></li>
      <li class="flex items-center gap-2"><span class="size-2.5 rounded-sm" style:background={QuestColors.NEUTRAL} aria-hidden="true"></span>{t("section.bonus")} <span class="numerals text-ash">{r.bonusTime.toHoursMinutes()}</span></li>
    </ul>
  </section>
</div>

<section aria-labelledby="daily-goals" class="mt-14 border-t border-seam pt-8">
  <h2 id="daily-goals" class="mb-1 text-xl">{t("review.daily.title")}</h2>
  <DailyGoalHistory rows={view.dailyHistory} weeks={ReviewView.HISTORY_WEEKS} />
</section>

<section aria-labelledby="not-done" class="mt-14 border-t border-seam pt-8">
  <h2 id="not-done" class="text-xl">{t("review.notDone")}</h2>
  {#if r.avoidance.manualShare > 0}
    <p class="mt-2 text-sm text-ash">{t("review.manualShare", { percent: rt.i18n.percent(r.avoidance.manualShare) })}</p>
  {/if}
  <div class="mt-6 grid gap-8 md:grid-cols-3">
    <div>
      <h3 class="mb-3 text-base text-ash">{t("review.belowTarget")}</h3>
      <ul class="flex flex-col gap-2 text-sm">
        {#each r.avoidance.questsBelowTarget as q (q.quest.id)}
          <li class="flex justify-between gap-3"><span class="truncate">{q.quest.icon} {q.quest.title}</span><span class="numerals text-ash">{q.time.toHoursMinutes()} / {q.target.toHoursMinutes()}</span></li>
        {:else}<li class="text-dim">{t("review.nothing")}</li>{/each}
      </ul>
    </div>
    <div>
      <h3 class="mb-3 text-base text-ash">{t("review.mostPostponed")}</h3>
      <ul class="flex flex-col gap-2 text-sm">
        {#each r.avoidance.mostPostponed as task (task.id)}
          <li class="flex justify-between gap-3"><span class="truncate">{task.title}</span><span class="text-ash">{t("task.postponed", { count: task.postponeCount })}</span></li>
        {:else}<li class="text-dim">{t("review.nothing")}</li>{/each}
      </ul>
    </div>
    <div>
      <h3 class="mb-3 text-base text-ash">{t("review.oldestPool")}</h3>
      <ul class="flex flex-col gap-2 text-sm">
        {#each r.avoidance.oldestInPool as entry (entry.task.id)}
          <li class="flex justify-between gap-3"><span class="truncate">{entry.task.title}</span><span class="text-ash">{rt.i18n.poolAge(entry.days)}</span></li>
        {:else}<li class="text-dim">{t("review.nothing")}</li>{/each}
      </ul>
    </div>
  </div>
</section>
