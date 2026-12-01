<script lang="ts">
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { HomeView } from "#lib/views/HomeView.svelte.ts";
  import AddTask from "#lib/ui/AddTask.svelte";
  import TaskList from "#lib/ui/TaskList.svelte";
  import ProgressBar from "#lib/ui/ProgressBar.svelte";
  import DayTimeline from "#lib/ui/DayTimeline.svelte";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const view = new HomeView(rt);
  const firstQuest = $derived(rt.read(() => rt.ws.quests.active()[0]?.id ?? null));
</script>

<svelte:head><title>{t("nav.home")} · Aplomb</title></svelte:head>

<div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
  <section aria-labelledby="today-title" use:view.board.attach>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <h1 id="today-title" class="text-2xl">{rt.i18n.longDate(rt.today)}</h1>
      <div class="w-full max-w-64">
        <div class="flex items-baseline justify-between text-sm">
          <span class="text-ash">{t("home.progress")}</span>
          <span class="numerals">
            <span class="text-bone">{view.progress.questTime.toHoursMinutes()}</span>
            <span class="text-dim">/ {view.progress.target.toHoursMinutes()}</span>
          </span>
        </div>
        <div class="mt-1.5">
          <ProgressBar
            value={view.progress.questTime.minutes}
            max={view.progress.target.minutes}
            label={t("home.progress")}
          />
        </div>
      </div>
    </div>

    <section class="mt-8" aria-labelledby="quest-work-title">
      <h2 id="quest-work-title" class="mb-3 text-lg">{t("section.questWork")}</h2>
      <div class="mb-3">
        <AddTask
          placeholder={t("task.addQuestWork")}
          destination={{ kind: "day", day: rt.today }}
          questId={firstQuest}
        />
      </div>
      <TaskList zone="questWork" tasks={view.questWork.open} label={t("section.questWork")} />
      {#if view.questWork.open.length === 0 && view.bonus.open.length === 0}
        <div class="mt-2 flex items-center gap-4 rounded-md border border-dashed border-seam px-5 py-6">
          <svg viewBox="16 4 32 56" width="18" height="30" aria-hidden="true" class="shrink-0">
            <line x1="32" y1="9" x2="32" y2="27" stroke="var(--color-plumb)" stroke-width="3" stroke-linecap="round" />
            <path d="M32 26 L42 37 Q42 44 37 48 L32 56 L27 48 Q22 44 22 37 Z" fill="var(--color-plumb)" />
          </svg>
          <div>
            <p class="font-display text-base">{t("home.emptyTitle")}</p>
            <p class="text-sm text-ash">{t("home.empty")}</p>
          </div>
          <a href="/plan" class="ml-auto shrink-0 rounded-md border border-seam px-3 py-1.5 text-sm hover:border-plumb hover:text-plumb">{t("nav.plan")}</a>
        </div>
      {/if}
    </section>

    <section class="mt-10" aria-labelledby="bonus-title">
      <div class="mb-3 flex items-center justify-between">
        <h2 id="bonus-title" class="text-lg text-ash">{t("section.bonus")}</h2>
        <button
          type="button"
          aria-expanded={!view.bonusCollapsed.value}
          aria-controls="bonus-list"
          onclick={() => view.bonusCollapsed.toggle()}
          class="flex items-center gap-1 rounded-sm px-2 py-1 text-sm text-ash hover:text-bone"
        >
          {view.bonusCollapsed.value
            ? t("section.expandBonus", { count: view.bonus.open.length })
            : t("section.collapseBonus")}
          <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true" class={view.bonusCollapsed.value ? "" : "rotate-180"}>
            <path d="M1 1l4 4 4-4" stroke="currentColor" fill="none" stroke-width="1.5" />
          </svg>
        </button>
      </div>
      <div id="bonus-list" hidden={view.bonusCollapsed.value}>
        <div class="mb-3">
          <AddTask placeholder={t("task.addBonus")} destination={{ kind: "day", day: rt.today }} />
        </div>
        <TaskList zone="bonus" order={1} tasks={view.bonus.open} label={t("section.bonus")} />
      </div>
    </section>

    {#if view.questWork.done.length + view.bonus.done.length > 0}
      <section class="mt-10" aria-labelledby="done-title">
        <div class="mb-3 flex items-center justify-between">
          <h2 id="done-title" class="text-lg text-ash">{t("section.done")}</h2>
          <button
            type="button"
            aria-expanded={!view.doneCollapsed.value}
            aria-controls="done-list"
            onclick={() => view.doneCollapsed.toggle()}
            class="rounded-sm px-2 py-1 text-sm text-ash hover:text-bone"
          >
            {view.doneCollapsed.value
              ? t("section.showDone", { count: view.questWork.done.length + view.bonus.done.length })
              : t("section.hideDone")}
          </button>
        </div>
        <div id="done-list" hidden={view.doneCollapsed.value}>
          <TaskList zone="done" order={2} tasks={[...view.questWork.done, ...view.bonus.done]} label={t("section.done")} compact />
        </div>
      </section>
    {/if}
  </section>

  <aside aria-labelledby="log-title" class="lg:sticky lg:top-20 lg:self-start">
    <h2 id="log-title" class="mb-4 text-lg">{t("home.log")}</h2>
    {#if view.log.length === 0}
      <p class="mb-4 text-sm text-dim">{t("home.logEmpty")}</p>
    {/if}
    <div class="max-h-[calc(100dvh-10rem)] overflow-y-auto pt-2 pr-1">
      <DayTimeline
        slices={view.log}
        startHour={view.settings.dayStartHour}
        endHour={view.settings.dayEndHour}
        showNow
      />
    </div>
  </aside>
</div>
