<script lang="ts">
  import { DayVerdict, UndoLabel, type Task } from "@aplomb/core";
  import GoalChip from "#lib/goals/GoalChip.svelte";
  import { VerdictView } from "#lib/goals/VerdictView.ts";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import QuestBadge from "./QuestBadge.svelte";

  const {
    task,
    showAge = false,
    compact = false,
  }: { task: Task; showAge?: boolean; compact?: boolean } = $props();

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const quest = $derived(rt.read(() => (task.questId ? rt.ws.quests.get(task.questId) : undefined)));
  const tracked = $derived(rt.live(() => rt.ws.tracking.tracker.trackedFor(task.id)));
  const running = $derived(rt.live(() => rt.ws.tracking.tracker.isRunningFor(task.id)));
  const days = $derived(task.daysInPool(rt.today));
  /** The quest's daily minimum on the task's day: the row turns green once reached, red once missed. */
  const goal = $derived(
    task.questId && !task.isInPool() ? rt.dailyGoals.status(task.questId, task.placement.date) : null,
  );
  const verdict = $derived(goal?.verdict ?? DayVerdict.None);
  const menuId = $derived(`task-menu-${task.id.replace(/[^\w-]/g, "")}`);
  const anchor = $derived(`--${menuId}`);

  let renaming = $state(false);
  let draft = $state("");

  function startRename(): void {
    draft = task.title;
    renaming = true;
  }

  function finishRename(save: boolean): void {
    if (save) rt.ws.tasks.rename(task.id, draft);
    renaming = false;
  }

  function closeMenu(): void {
    document.getElementById(menuId)?.hidePopover();
  }

  function assign(questId: string | null): void {
    rt.ws.tasks.assignQuest(task.id, questId);
    closeMenu();
  }

  function move(kind: "pool" | "today"): void {
    closeMenu();
    rt.perform(UndoLabel.TaskMoved, task.title, () =>
      rt.ws.tasks.drop(task.id, {
        destination: kind === "pool" ? { kind: "pool" } : { kind: "day", day: rt.today },
        beforeId: null,
        afterId: null,
      }),
    );
  }

  function remove(): void {
    closeMenu();
    rt.perform(UndoLabel.TaskDeleted, task.title, () => rt.ws.tasks.remove(task.id));
  }

  /** Completing is undoable from a toast; reopening is the checkbox itself. */
  function toggle(): void {
    if (task.isDone()) rt.ws.tasks.reopen(task.id);
    else rt.perform(UndoLabel.TaskCompleted, task.title, () => rt.ws.tasks.complete(task.id));
  }

  const ageLabel = $derived(rt.i18n.poolAge(days));
  /** The second line only when it has something to say (quest, pool age, postponements). */
  const hasMeta = $derived(
    !(compact && task.isDone()) && ((!compact && !!quest) || (showAge && !task.isDone()) || task.postponeCount > 0),
  );
  const ageTone = $derived(days >= 30 ? "text-alert" : days >= 14 ? "text-plumb" : days >= 7 ? "text-bone" : "text-dim");
</script>

<div
  class={[
    "hover-scope group grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-transparent bg-slate px-2 transition-[background-color,border-color,opacity] duration-150 hover:border-seam",
    compact ? "py-1.5" : "py-2",
    running && "running-laser",
    task.isDone() && "is-done",
    "goal-surface",
    "has-[[data-handle]:focus-visible]:outline has-[[data-handle]:focus-visible]:outline-2 has-[[data-handle]:focus-visible]:outline-plumb",
  ]}
  data-goal={VerdictView.attribute(verdict)}
>
  <button
    type="button"
    data-handle
    class="hover-reveal cursor-grab touch-none rounded-sm px-0.5 text-dim select-none hover:text-bone"
    aria-label={t("task.drag", { title: task.title })}
    title={t("task.drag", { title: task.title })}
  >
    <svg viewBox="0 0 8 14" width="8" height="14" aria-hidden="true" fill="currentColor">
      <circle cx="2" cy="2" r="1.2" /><circle cx="6" cy="2" r="1.2" /><circle cx="2" cy="7" r="1.2" />
      <circle cx="6" cy="7" r="1.2" /><circle cx="2" cy="12" r="1.2" /><circle cx="6" cy="12" r="1.2" />
    </svg>
  </button>

  <input
    type="checkbox"
    checked={task.isDone()}
    onchange={toggle}
    aria-label={task.isDone() ? t("task.reopen", { title: task.title }) : t("task.complete", { title: task.title })}
    class="hover-reveal size-4 rounded-sm"
  />

  <div class="flex min-w-0 items-center gap-2">
    {#if compact && quest}
      <span class="h-4 w-0.5 shrink-0 rounded-full" style:background={quest.color.value} title={quest.title} aria-hidden="true"></span>
    {/if}
    <div class="min-w-0 flex-1">
    {#if renaming}
      <!-- svelte-ignore a11y_autofocus -->
      <input
        bind:value={draft}
        autofocus
        aria-label={t("task.rename")}
        onblur={() => finishRename(true)}
        onkeydown={(e) => {
          if (e.key === "Enter" && !e.isComposing) finishRename(true);
          if (e.key === "Escape") finishRename(false);
        }}
        class="w-full rounded-sm bg-raised px-1 text-sm focus:outline-none"
      />
    {:else}
      <a
        href={`/focus/${encodeURIComponent(task.id)}`}
        class={[
          "block w-full truncate rounded-sm text-left text-sm hover:underline hover:decoration-dim hover:underline-offset-4",
          task.isDone() && "text-ash line-through decoration-dim",
        ]}
        title={task.title}
      >
        {task.title}
      </a>
    {/if}
    {#if hasMeta}
      <div class="mt-1 flex flex-wrap items-center gap-1.5">
        {#if quest}<QuestBadge {quest} />{/if}
        {#if showAge && !task.isDone()}
          <!-- Ageing is the point of the pool: from a week on it stays visible, before that on hover. -->
          <span class={["text-xs", ageTone, days < 7 && "hover-reveal"]}>{ageLabel}</span>
        {/if}
        {#if task.postponeCount > 0}
          <span class="hover-reveal text-xs text-dim">{t("task.postponed", { count: task.postponeCount })}</span>
        {/if}
      </div>
    {/if}
    </div>
  </div>

  <div class="flex items-center gap-1">
    {#if goal && verdict !== DayVerdict.None}
      <GoalChip status={goal} name={quest?.title} iconOnly />
    {/if}
    {#if !tracked.isZero()}
      <span class={["numerals text-xs", running ? "text-plumb" : "text-ash"]}>{tracked.toStopwatch()}</span>
    {/if}
      <button
        type="button"
        onclick={() => rt.ws.tracking.focus(task).press()}
        class={["grid size-7 place-items-center rounded-sm hover:bg-raised", running ? "text-plumb" : "hover-reveal text-ash hover:text-plumb"]}
        aria-label={running ? t("task.pause", { title: task.title }) : t("task.start", { title: task.title })}
        title={running ? t("task.pause", { title: task.title }) : t("task.start", { title: task.title })}
      >
        {#if running}
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" fill="currentColor"><rect x="2" y="1.5" width="3" height="9" rx="0.5" /><rect x="7" y="1.5" width="3" height="9" rx="0.5" /></svg>
        {:else}
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" fill="currentColor"><path d="M2 1l9 5-9 5z" /></svg>
        {/if}
      </button>
    <button
      type="button"
      popovertarget={menuId}
      style:anchor-name={anchor}
      class="hover-reveal grid size-7 place-items-center rounded-sm text-dim hover:bg-raised hover:text-bone"
      aria-label={t("task.actions")}
      title={t("task.actions")}
    >
      <svg viewBox="0 0 14 4" width="14" height="4" aria-hidden="true" fill="currentColor">
        <circle cx="2" cy="2" r="1.5" /><circle cx="7" cy="2" r="1.5" /><circle cx="12" cy="2" r="1.5" />
      </svg>
    </button>
    <div
      id={menuId}
      popover
      class="task-menu m-0 min-w-56 rounded-md border border-seam bg-raised p-1 text-sm text-bone shadow-xl"
      style:position-anchor={anchor}
    >
      <p class="px-2 pt-1 pb-0.5 text-xs text-dim">{t("task.quest")}</p>
      <ul>
        {#each rt.read(() => rt.ws.quests.active()) as q (q.id)}
          <li>
            <button type="button" class="menu-item" aria-pressed={task.questId === q.id} onclick={() => assign(q.id)}>
              <span aria-hidden="true" style:color={q.color.value}>{q.icon}</span>
              {q.title}
            </button>
          </li>
        {/each}
        <li>
          <button type="button" class="menu-item" aria-pressed={task.questId === null} onclick={() => assign(null)}>
            {t("task.noQuest")}
          </button>
        </li>
      </ul>
      <hr class="my-1 border-seam" />
      <ul>
        {#if !task.isInPool()}
          <li><button type="button" class="menu-item" onclick={() => move("pool")}>{t("task.toPool")}</button></li>
        {/if}
        {#if !task.placement.isOn(rt.today)}
          <li><button type="button" class="menu-item" onclick={() => move("today")}>{t("task.toToday")}</button></li>
        {/if}
        <li><button type="button" class="menu-item" onclick={startRename}>{t("task.rename")}</button></li>
        <li><button type="button" class="menu-item text-alert" onclick={remove}>{t("task.delete")}</button></li>
      </ul>
    </div>
  </div>
</div>

<style>
  .task-menu {
    transform-origin: top right;
    position-area: block-end span-inline-start;
    position-try-fallbacks: flip-block, flip-inline;
    margin-block-start: 4px;
  }

  :global(.menu-item) {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 0.5rem;
    border-radius: var(--radius-sm);
    padding: 0.375rem 0.5rem;
    text-align: left;
  }

  :global(.menu-item:hover),
  :global(.menu-item:focus-visible) {
    background: var(--color-seam);
  }

  :global(.menu-item[aria-pressed="true"]) {
    color: var(--color-plumb);
  }
</style>
