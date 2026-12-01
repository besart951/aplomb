<script lang="ts">
  import { AppErrorKind, Duration, ExhaustiveCheck, type AppError, type Quest } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import Modal from "./Modal.svelte";
  import { QuestColors } from "./QuestColors.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const icons = ["◆", "▲", "●", "■", "★", "✦", "⬢", "☀", "⚑", "✎", "♪", "⚙"];

  let modal = $state<Modal>();
  let editing = $state<Quest | null>(null);
  let title = $state("");
  let milestone = $state("");
  let why = $state("");
  let icon = $state("◆");
  let color = $state(QuestColors.PALETTE[0] ?? QuestColors.NEUTRAL);
  let hours = $state(10);
  /** Minimum hours per weekday, Monday … Sunday (0 = no minimum). */
  let daily = $state<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const weekdays = [1, 2, 3, 4, 5, 6, 7] as const;
  const dailyMinutes = $derived(daily.map((h) => Math.max(0, Math.round((Number(h) || 0) * 60))));
  const dailySet = $derived(dailyMinutes.some((m) => m > 0));
  const dailyTotal = $derived(Duration.ofMinutes(dailyMinutes.reduce((a, b) => a + b, 0)));
  let error = $state("");

  export function create(): void {
    editing = null;
    title = milestone = why = error = "";
    icon = "◆";
    color = QuestColors.suggest(rt.ws.quests.active().map((q) => q.color.value));
    hours = 10;
    daily = [0, 0, 0, 0, 0, 0, 0];
    modal?.open();
  }

  export function edit(quest: Quest): void {
    editing = quest;
    title = quest.title;
    milestone = quest.milestone;
    why = quest.why;
    icon = quest.icon;
    color = quest.color.value;
    const goals = rt.ws.quests.goals();
    hours = Math.round(goals.targetFor(quest.id, rt.today).hours * 10) / 10;
    const minimums = goals.minimumsFor(quest.id, rt.today);
    daily = weekdays.map((d) => Math.round(minimums.on(d).hours * 100) / 100);
    error = "";
    modal?.open();
  }

  function message(e: AppError): string {
    switch (e.kind) {
      case AppErrorKind.EmptyTitle:
        return t("quests.form.emptyTitle");
      case AppErrorKind.ActiveQuestLimit:
        return t("quests.limit", { limit: e.limit });
      case AppErrorKind.InvalidColor:
      case AppErrorKind.NotFound:
        return e.kind;
      default:
        return ExhaustiveCheck.never(e);
    }
  }

  function save(event: SubmitEvent): void {
    event.preventDefault();
    const input = { title, milestone, why, icon, color, weeklyHours: Number(hours) || 0, dailyMinutes };
    const result = editing ? rt.ws.quests.edit(editing.id, input) : rt.ws.quests.create(input);
    if (result.ok) modal?.close();
    else error = message(result.error);
  }
</script>

<Modal bind:this={modal} title={editing ? t("quests.edit") : t("quests.new")}>
  <form onsubmit={save} class="flex flex-col gap-3">
    <label class="flex flex-col gap-1 text-sm">
      {t("quests.form.title")}
      <input bind:value={title} required class="field" />
    </label>
    <label class="flex flex-col gap-1 text-sm">
      {t("quests.form.milestone")}
      <input bind:value={milestone} class="field" />
    </label>
    <label class="flex flex-col gap-1 text-sm">
      {t("quests.form.why")}
      <textarea bind:value={why} rows="2" class="field"></textarea>
    </label>
    <fieldset class="flex flex-col gap-1 text-sm">
      <legend class="mb-1">{t("quests.form.daily")}</legend>
      <p id="daily-hint" class="text-xs text-dim">{t("quests.form.dailyHint")}</p>
      <div class="daily-grid mt-1 grid gap-1.5">
        {#each weekdays as day, i (day)}
          <label class="flex flex-col items-center gap-1 text-xs text-ash">
            {t(`weekday.short.${day}`)}
            <input
              type="number"
              inputmode="decimal"
              min="0"
              max="24"
              step="0.25"
              bind:value={daily[i]}
              aria-describedby="daily-hint"
              class="field w-full px-1 text-center text-sm text-bone"
            />
          </label>
        {/each}
      </div>
    </fieldset>
    <label class="flex flex-col gap-1 text-sm">
      {t("quests.form.hours")}
      {#if dailySet}
        <output class="numerals text-ash">{t("quests.form.dailyTotal", { total: dailyTotal.toHoursMinutes() })}</output>
      {:else}
        <input type="number" min="0" max="80" step="0.5" bind:value={hours} class="field w-32" />
      {/if}
    </label>
    <fieldset class="flex flex-col gap-1 text-sm">
      <legend class="mb-1">{t("quests.form.icon")}</legend>
      <div class="flex flex-wrap gap-1">
        {#each icons as glyph (glyph)}
          <label class="grid size-8 cursor-pointer place-items-center rounded-sm border border-seam has-checked:border-plumb has-checked:text-plumb">
            <input type="radio" bind:group={icon} value={glyph} class="sr-only" />
            {glyph}
          </label>
        {/each}
      </div>
    </fieldset>
    <fieldset class="flex flex-col gap-1 text-sm">
      <legend class="mb-1">{t("quests.form.color")}</legend>
      <div class="flex flex-wrap items-center gap-2">
        {#each QuestColors.PALETTE as swatch (swatch)}
          <label class="size-7 cursor-pointer rounded-full ring-offset-2 ring-offset-raised has-checked:ring-2 has-checked:ring-bone" style:background={swatch}>
            <input type="radio" bind:group={color} value={swatch} class="sr-only" aria-label={swatch} />
          </label>
        {/each}
        <input type="color" bind:value={color} aria-label={t("quests.form.color")} class="h-7 w-9 rounded-sm bg-transparent" />
      </div>
    </fieldset>
    <p role="alert" class="min-h-5 text-sm text-alert">{error}</p>
    <div class="flex justify-end gap-2">
      <button type="button" onclick={() => modal?.close()} class="rounded-md px-4 py-2 text-sm text-ash hover:text-bone">{t("quests.form.cancel")}</button>
      <button class="rounded-md bg-plumb px-4 py-2 text-sm font-medium text-ink">{t("quests.form.save")}</button>
    </div>
  </form>
</Modal>

<style>
  .daily-grid {
    grid-template-columns: repeat(auto-fit, minmax(2.75rem, 1fr));
  }
</style>
