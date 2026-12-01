<script lang="ts">
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { CalendarView } from "#lib/views/CalendarView.svelte.ts";
  import DayTimeline from "#lib/ui/DayTimeline.svelte";
  import ProgressBar from "#lib/ui/ProgressBar.svelte";
  import EntryDialog from "#lib/ui/EntryDialog.svelte";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const view = new CalendarView(rt);
  let dialog = $state<EntryDialog>();
  const hourHeight = 40;
</script>

<svelte:head><title>{t("nav.calendar")} · Aplomb</title></svelte:head>

<div class="flex flex-wrap items-center justify-between gap-4">
  <div class="flex items-center gap-3">
    <h1 class="text-2xl">{rt.i18n.shortDate(view.week.week.start)} – {rt.i18n.shortDate(view.week.week.end)}</h1>
    <div class="flex items-center rounded-md border border-seam">
      <button type="button" onclick={() => view.shift(-1)} class="px-3 py-1.5 text-ash hover:text-bone" aria-label={t("plan.previous")}>‹</button>
      <button type="button" onclick={() => view.thisWeek()} class="border-x border-seam px-3 py-1.5 text-sm hover:text-plumb">{t("calendar.thisWeek")}</button>
      <button type="button" onclick={() => view.shift(1)} class="px-3 py-1.5 text-ash hover:text-bone" aria-label={t("plan.next")}>›</button>
    </div>
  </div>
  <div class="flex items-center gap-4">
    <div class="w-56">
      <p class="numerals text-right text-sm">
        {t("calendar.weekGoal", { done: view.week.questTime.toHoursMinutes(), goal: view.week.target.toHoursMinutes() })}
      </p>
      <div class="mt-1.5">
        <ProgressBar value={view.week.questTime.minutes} max={view.week.target.minutes} label={t("review.questHours")} />
      </div>
    </div>
    <button type="button" onclick={() => dialog?.create(rt.today)} class="rounded-md border border-seam px-3 py-1.5 text-sm hover:bg-raised">
      + {t("calendar.addEntry")}
    </button>
  </div>
</div>

<div class="mt-6 overflow-x-auto">
  <div class="grid min-w-[900px] grid-cols-7 gap-px rounded-md bg-seam">
    {#each view.week.days as day, i (day.date.toString())}
      {@const today = day.date.equals(rt.today)}
      <section aria-label={rt.i18n.longDate(day.date)} class="bg-ink p-2">
        <h2 class="mb-4 flex items-baseline justify-between px-1 text-base">
          <span class={today ? "text-plumb" : ""}>{rt.i18n.weekdayShort(day.date)} <span class="numerals text-ash">{day.date.day}</span></span>
          <span class="numerals text-xs text-ash">{day.questTime.toHoursMinutes()}</span>
        </h2>
        <DayTimeline
          slices={day.slices}
          startHour={view.settings.dayStartHour}
          endHour={view.settings.dayEndHour}
          showNow={today}
          {hourHeight}
          labels={i === 0}
          onselect={(slice) => dialog?.edit(slice.entry)}
        />
      </section>
    {/each}
  </div>
</div>

<EntryDialog bind:this={dialog} />
