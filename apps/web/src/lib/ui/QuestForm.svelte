<script lang="ts">
  import { AppErrorKind, ExhaustiveCheck, type AppError, type Quest } from "@aplomb/core";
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
  let error = $state("");

  export function create(): void {
    editing = null;
    title = milestone = why = error = "";
    icon = "◆";
    color = QuestColors.suggest(rt.ws.quests.active().map((q) => q.color.value));
    hours = 10;
    modal?.open();
  }

  export function edit(quest: Quest): void {
    editing = quest;
    title = quest.title;
    milestone = quest.milestone;
    why = quest.why;
    icon = quest.icon;
    color = quest.color.value;
    hours = Math.round(rt.ws.quests.goals().targetFor(quest.id, rt.today).hours * 10) / 10;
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
    const input = { title, milestone, why, icon, color, weeklyHours: Number(hours) || 0 };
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
    <label class="flex flex-col gap-1 text-sm">
      {t("quests.form.hours")}
      <input type="number" min="0" max="80" step="0.5" bind:value={hours} class="field w-32" />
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
