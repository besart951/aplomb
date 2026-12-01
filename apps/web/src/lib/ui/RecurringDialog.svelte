<script lang="ts">
  import { ExhaustiveCheck, RecurrenceKind, type RecurrenceRule, type Weekday } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import Modal from "./Modal.svelte";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  let modal = $state<Modal>();
  let title = $state("");
  let questId = $state("");
  let kind = $state<RecurrenceKind>(RecurrenceKind.Weekdays);
  let days = $state<Weekday[]>([1, 2, 3, 4, 5]);
  let dayOfMonth = $state(1);
  const weekdays: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];

  const templates = $derived(rt.read(() => rt.ws.recurring.all()));
  const quests = $derived(rt.read(() => rt.ws.quests.active()));

  export function open(): void {
    modal?.open();
  }

  function rule(): RecurrenceRule {
    switch (kind) {
      case RecurrenceKind.Daily:
        return { kind };
      case RecurrenceKind.Weekdays:
        return { kind, days: [...days].sort() };
      case RecurrenceKind.Monthly:
        return { kind, dayOfMonth: Math.min(31, Math.max(1, Math.round(dayOfMonth))) };
      default:
        return ExhaustiveCheck.never(kind);
    }
  }

  function describe(r: RecurrenceRule): string {
    switch (r.kind) {
      case RecurrenceKind.Daily:
        return t("recurring.daily");
      case RecurrenceKind.Weekdays:
        return r.days.map((d) => t(`weekday.short.${d}`)).join(", ");
      case RecurrenceKind.Monthly:
        return `${t("recurring.monthly")} ${r.dayOfMonth}`;
      default:
        return ExhaustiveCheck.never(r);
    }
  }

  function add(event: SubmitEvent): void {
    event.preventDefault();
    if (!rt.ws.recurring.create({ title, questId: questId || null, rule: rule() })) return;
    title = "";
    rt.ws.startDay();
  }

  function toggleDay(day: Weekday): void {
    days = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
  }
</script>

<Modal bind:this={modal} title={t("recurring.title")} wide>
  <ul class="flex flex-col gap-2">
    {#each templates as template (template.id)}
      <li class="flex items-center justify-between gap-3 rounded-md bg-slate px-3 py-2">
        <div class="min-w-0">
          <p class="truncate">{template.title}</p>
          <p class="text-xs text-ash">{describe(template.rule)}</p>
        </div>
        <div class="flex shrink-0 items-center gap-3">
          <label class="flex items-center gap-1.5 text-xs text-ash">
            <input
              type="checkbox"
              checked={template.active}
              onchange={(e) =>
                rt.ws.recurring.update(template.id, {
                  title: template.title,
                  questId: template.questId,
                  rule: template.rule,
                  active: e.currentTarget.checked,
                })}
            />
            {t("recurring.active")}
          </label>
          <button type="button" onclick={() => rt.ws.recurring.remove(template.id)} class="text-xs text-alert hover:underline">
            {t("recurring.remove")}
          </button>
        </div>
      </li>
    {:else}
      <li class="text-sm text-dim">{t("recurring.empty")}</li>
    {/each}
  </ul>

  <form onsubmit={add} class="flex flex-col gap-3 border-t border-seam pt-4">
    <label class="flex flex-col gap-1 text-sm">
      {t("quests.form.title")}
      <input bind:value={title} required class="field" />
    </label>
    <label class="flex flex-col gap-1 text-sm">
      {t("task.quest")}
      <select bind:value={questId} class="field">
        <option value="">{t("task.noQuest")}</option>
        {#each quests as quest (quest.id)}<option value={quest.id}>{quest.icon} {quest.title}</option>{/each}
      </select>
    </label>
    <fieldset class="flex flex-col gap-2 text-sm">
      <legend class="mb-1">{t("recurring.title")}</legend>
      <label class="flex items-center gap-2"><input type="radio" bind:group={kind} value={RecurrenceKind.Daily} /> {t("recurring.daily")}</label>
      <label class="flex items-center gap-2"><input type="radio" bind:group={kind} value={RecurrenceKind.Weekdays} /> {t("recurring.weekdays")}</label>
      {#if kind === RecurrenceKind.Weekdays}
        <div class="ml-6 flex flex-wrap gap-1">
          {#each weekdays as day (day)}
            <button
              type="button"
              aria-pressed={days.includes(day)}
              onclick={() => toggleDay(day)}
              class="rounded-sm border border-seam px-2 py-1 text-xs aria-pressed:border-plumb aria-pressed:text-plumb"
            >
              {t(`weekday.short.${day}`)}
            </button>
          {/each}
        </div>
      {/if}
      <label class="flex items-center gap-2">
        <input type="radio" bind:group={kind} value={RecurrenceKind.Monthly} /> {t("recurring.monthly")}
        <input type="number" min="1" max="31" bind:value={dayOfMonth} disabled={kind !== RecurrenceKind.Monthly} class="field w-20 py-1" />
      </label>
    </fieldset>
    <button class="self-end rounded-md bg-plumb px-4 py-2 text-sm font-medium text-ink">{t("recurring.add")}</button>
  </form>
</Modal>
