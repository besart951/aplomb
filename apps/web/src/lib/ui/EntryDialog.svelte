<script lang="ts">
  import { LocalDate, UndoLabel, type TimeEntry } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import Modal from "./Modal.svelte";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const calendar = rt.ws.context.calendar;
  let modal = $state<Modal>();
  let entry = $state<TimeEntry | null>(null);
  let taskId = $state("");
  let date = $state("");
  let start = $state("09:00");
  let end = $state("10:00");

  const tasks = $derived(rt.read(() => rt.ws.tasks.all().sort((a, b) => a.title.localeCompare(b.title))));

  const clock = (ms: number) => {
    const minutes = calendar.minuteOfDay(ms);
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  };

  const instant = (day: string, time: string) => {
    const [h = "0", m = "0"] = time.split(":");
    return calendar.instantAt(LocalDate.parse(day), Number(h) * 60 + Number(m));
  };

  export function create(day: LocalDate): void {
    entry = null;
    taskId = tasks[0]?.id ?? "";
    date = day.toString();
    start = "09:00";
    end = "10:00";
    modal?.open();
  }

  export function edit(existing: TimeEntry): void {
    entry = existing;
    taskId = existing.taskId;
    date = calendar.dateOf(existing.startedAt).toString();
    start = clock(existing.startedAt);
    end = clock(existing.endOr(rt.now));
    modal?.open();
  }

  function save(event: SubmitEvent): void {
    event.preventDefault();
    const from = instant(date, start);
    const to = instant(date, end);
    if (entry) rt.ws.tracking.retime(entry.id, from, to);
    else rt.ws.tracking.addManual(taskId, from, to);
    modal?.close();
  }

  function remove(): void {
    const current = entry;
    modal?.close();
    if (!current) return;
    const title = rt.ws.tasks.get(current.taskId)?.title ?? "—";
    rt.perform(UndoLabel.EntryDeleted, title, () => rt.ws.tracking.removeEntry(current.id));
  }
</script>

<Modal bind:this={modal} title={entry ? t("calendar.editEntry") : t("calendar.addEntry")}>
  <form onsubmit={save} class="flex flex-col gap-3">
    <label class="flex flex-col gap-1 text-sm">
      {t("calendar.task")}
      <select bind:value={taskId} disabled={entry !== null} required class="field">
        {#each tasks as task (task.id)}<option value={task.id}>{task.title}</option>{/each}
      </select>
    </label>
    <div class="grid grid-cols-3 gap-2">
      <label class="col-span-3 flex flex-col gap-1 text-sm sm:col-span-1">
        <span class="sr-only">Date</span>
        <input type="date" bind:value={date} required class="field" />
      </label>
      <label class="flex flex-col gap-1 text-sm">
        <span class="sr-only">{t("calendar.start")}</span>
        <input type="time" bind:value={start} required aria-label={t("calendar.start")} class="field" />
      </label>
      <label class="flex flex-col gap-1 text-sm">
        <span class="sr-only">{t("calendar.end")}</span>
        <input type="time" bind:value={end} required aria-label={t("calendar.end")} class="field" />
      </label>
    </div>
    <div class="flex items-center justify-between gap-2 pt-2">
      {#if entry}
        <button type="button" onclick={remove} class="text-sm text-alert hover:underline">{t("calendar.delete")}</button>
      {:else}
        <span></span>
      {/if}
      <button class="rounded-md bg-plumb px-4 py-2 text-sm font-medium text-ink">{t("calendar.save")}</button>
    </div>
  </form>
</Modal>
