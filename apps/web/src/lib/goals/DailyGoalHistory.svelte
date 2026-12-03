<script lang="ts">
  import { DayVerdict, type DailyGoalRow, type DailyGoalStatus } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { VerdictView } from "./VerdictView.ts";

  const { rows, weeks }: { rows: readonly DailyGoalRow[]; weeks: number } = $props();
  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const weekdays = [1, 2, 3, 4, 5, 6, 7] as const;

  /**
   * Monday-first weeks, starting with the first week that had a minimum (weeks
   * before the goal existed are left out); the current week is padded with empty future days.
   */
  function byWeek(days: readonly DailyGoalStatus[]): (DailyGoalStatus | null)[][] {
    const result: (DailyGoalStatus | null)[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      const week: (DailyGoalStatus | null)[] = days.slice(i, i + 7);
      while (week.length < 7) week.push(null);
      result.push(week);
    }
    const first = result.findIndex((week) => week.some((day) => day && day.verdict !== DayVerdict.None));
    return first === -1 ? result : result.slice(first);
  }

  function cellLabel(day: DailyGoalStatus): string {
    return t("goal.cell", {
      date: rt.i18n.longDate(day.date),
      tracked: day.tracked.toHoursMinutes(),
      minimum: day.minimum.toHoursMinutes(),
      verdict: t(VerdictView.label(day.verdict)),
    });
  }
</script>

<p class="text-sm text-ash">{t("review.daily.hint", { weeks })}</p>
{#if rows.length === 0}
  <p class="mt-4 max-w-prose text-sm text-dim">{t("review.daily.empty")}</p>
{:else}
  <div class="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
    {#each rows as row (row.quest.id)}
      {@const captionId = `daily-${row.quest.id.replace(/[^\w-]/g, "")}`}
      <!-- Scrollable region: focusable so keyboard users can scroll it (Modern Web Guidance, responsive tables). -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div tabindex="0" role="region" aria-labelledby={captionId} class="history-wrapper rounded-md">
        <table class="history">
          <caption id={captionId} class="mb-3 text-left">
            <span class="flex items-center gap-2 text-base">
              <span style:color={row.quest.color.value} aria-hidden="true">{row.quest.icon}</span>
              {row.quest.title}
            </span>
            <span class="text-sm text-ash">{t("review.daily.summary", { met: row.met, missed: row.missed })}</span>
          </caption>
          <thead>
            <tr>
              <td></td>
              {#each weekdays as day (day)}
                <th scope="col" class="w-8 pb-1 text-xs font-normal text-dim">{t(`weekday.short.${day}`)}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each byWeek(row.days) as week, w (w)}
              <tr>
                <th scope="row" class="pr-2 text-right text-xs font-normal whitespace-nowrap text-dim">
                  {#if week[0]}
                    <span aria-hidden="true">{rt.i18n.shortDate(week[0].date)}</span>
                    <span class="sr-only">{t("review.daily.week", { date: rt.i18n.longDate(week[0].date) })}</span>
                  {/if}
                </th>
                {#each week as day, d (d)}
                  <td>
                    {#if day}
                      <span class="cell" data-goal={VerdictView.attribute(day.verdict)} title={day.verdict === DayVerdict.None ? undefined : cellLabel(day)}>
                        <span aria-hidden="true">{VerdictView.icon(day.verdict) || "·"}</span>
                        <span class="sr-only">{day.verdict === DayVerdict.None ? `${rt.i18n.longDate(day.date)}: ${t("goal.none")}` : cellLabel(day)}</span>
                      </span>
                    {/if}
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/each}
  </div>
{/if}

<style>
  .history-wrapper {
    overflow-x: auto;
    max-inline-size: 100%;
  }

  .history {
    border-collapse: separate;
    border-spacing: 3px;
  }

  .cell {
    transition:
      background-color var(--duration-base) ease,
      border-color var(--duration-base) ease,
      color var(--duration-base) ease;
    display: grid;
    place-items: center;
    inline-size: 2rem;
    block-size: 2rem;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-seam);
    color: var(--color-dim);
    font-size: var(--text-sm);
  }

  .cell[data-goal="met"] {
    border-color: color-mix(in oklab, var(--color-success) 60%, transparent);
    background: color-mix(in oklab, var(--color-success) 22%, transparent);
    color: var(--color-success);
    font-weight: 600;
  }

  .cell[data-goal="missed"] {
    border-color: color-mix(in oklab, var(--color-alert) 60%, transparent);
    background: color-mix(in oklab, var(--color-alert) 18%, transparent);
    color: var(--color-alert);
    font-weight: 600;
  }

  .cell[data-goal="pending"] {
    border-style: dashed;
    color: var(--color-ash);
  }

  @media (forced-colors: active) {
    .cell[data-goal="missed"] {
      border-style: double;
      border-width: 3px;
    }
  }
</style>
