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
  /** Only things that are visible at rest earn the second line, so rows never carry an empty one. */
  const hasMeta = $derived(
    !(compact && task.isDone()) && (!!quest || (compact && !tracked.isZero()) || (showAge && !task.isDone())),
  );
  const ageTone = $derived(days >= 30 ? "text-alert" : days >= 14 ? "text-plumb" : days >= 7 ? "text-bone" : "text-dim");
</script>

<div
  class={["task-row hover-scope goal-surface", compact && "is-compact", running && "running-laser", task.isDone() && "is-done"]}
  data-goal={VerdictView.attribute(verdict)}
>
  <input
    type="checkbox"
    checked={task.isDone()}
    onchange={toggle}
    aria-label={task.isDone() ? t("task.reopen", { title: task.title }) : t("task.complete", { title: task.title })}
    class="hover-reveal"
  />

  <div class="min-w-0">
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
      <a href={`/focus/${encodeURIComponent(task.id)}`} class="task-title" title={task.title}>{task.title}</a>
    {/if}
    {#if hasMeta}
      <div class="task-meta">
        {#if quest}<QuestBadge {quest} />{/if}
        {#if compact && !tracked.isZero()}
          <span class={["numerals", running ? "text-plumb" : "text-ash"]}>{tracked.toStopwatch()}</span>
        {/if}
        {#if compact && goal && verdict !== DayVerdict.None}
          <GoalChip status={goal} name={quest?.title} iconOnly />
        {/if}
        {#if showAge && !task.isDone()}
          <!-- Ageing is the point of the pool, so it always shows; the colour rises with age. -->
          <span class={ageTone}>{ageLabel}</span>
        {/if}
        {#if showAge && task.postponeCount > 0}
          <span>{t("task.postponed", { count: task.postponeCount })}</span>
        {/if}
      </div>
    {/if}
  </div>

  <div class="task-side">
    {#if !compact && goal && verdict !== DayVerdict.None}
      <GoalChip status={goal} name={quest?.title} iconOnly />
    {/if}
    {#if !compact && !tracked.isZero()}
      <span class={["numerals text-xs", running ? "text-plumb" : "text-ash"]}>{tracked.toStopwatch()}</span>
    {/if}
    <div class="task-actions">
      <button
        type="button"
        onclick={() => rt.ws.tracking.focus(task).press()}
        class={["icon-button", running ? "text-plumb" : "hover-reveal"]}
        aria-label={running ? t("task.pause", { title: task.title }) : t("task.start", { title: task.title })}
        title={running ? t("task.pause", { title: task.title }) : t("task.start", { title: task.title })}
      >
        {#if running}
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" fill="currentColor"><rect x="2" y="1.5" width="3" height="9" rx="0.5" /><rect x="7" y="1.5" width="3" height="9" rx="0.5" /></svg>
        {:else}
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" fill="currentColor"><path d="M2.5 1.5l8 4.5-8 4.5z" /></svg>
        {/if}
      </button>
      <button
        type="button"
        popovertarget={menuId}
        style:anchor-name={anchor}
        class="icon-button hover-reveal"
        aria-label={t("task.actions")}
        title={t("task.actions")}
      >
        <svg viewBox="0 0 14 4" width="14" height="4" aria-hidden="true" fill="currentColor">
          <circle cx="2" cy="2" r="1.4" /><circle cx="7" cy="2" r="1.4" /><circle cx="12" cy="2" r="1.4" />
        </svg>
      </button>
      <div id={menuId} popover class="task-menu menu-surface min-w-56 text-sm" style:position-anchor={anchor}>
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
      <button
        type="button"
        data-handle
        class="icon-button hover-reveal cursor-grab touch-none select-none"
        aria-label={t("task.drag", { title: task.title })}
        title={t("task.drag", { title: task.title })}
      >
        <svg viewBox="0 0 8 14" width="8" height="14" aria-hidden="true" fill="currentColor">
          <circle cx="2" cy="2" r="1.1" /><circle cx="6" cy="2" r="1.1" /><circle cx="2" cy="7" r="1.1" />
          <circle cx="6" cy="7" r="1.1" /><circle cx="2" cy="12" r="1.1" /><circle cx="6" cy="12" r="1.1" />
        </svg>
      </button>
    </div>
  </div>
</div>

<style>
  /* A row is flat at rest and gets a surface only on hover, focus or state (running, goal). */
  .task-row {
    /* Opaque at rest (the surface it sits on) so the floating actions can fade into it. */
    --row-bg: var(--goal-bg, var(--surface));
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.625rem;
    padding: 0.5rem 0.375rem 0.5rem 0.625rem;
    border: 1px solid transparent;
    border-radius: var(--radius-md);
    background: var(--row-bg);
    transition:
      background-color var(--duration-fast) ease,
      border-color var(--duration-fast) ease;

    &:is(:hover, :focus-within) {
      --row-bg: var(--goal-bg-hover, var(--color-raised));
    }

    &:has([data-handle]:focus-visible) {
      outline: 2px solid var(--color-plumb);
      outline-offset: 1px;
    }
  }

  .task-row.is-compact {
    padding-block: 0.4375rem;
    gap: 0.5rem;
  }

  .task-title {
    display: block;
    overflow: hidden;
    border-radius: var(--radius-sm);
    font-size: var(--text-sm);
    text-overflow: ellipsis;
    white-space: nowrap;
    text-decoration-line: underline;
    text-decoration-color: transparent;
    text-underline-offset: 4px;
    transition:
      color var(--duration-fast) ease,
      text-decoration-color var(--duration-fast) ease;

    &:hover {
      text-decoration-color: var(--color-dim);
    }
  }

  .is-done .task-title {
    color: var(--color-ash);
    text-decoration-line: line-through;
    text-decoration-color: var(--color-dim);
  }

  .task-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 0.625rem;
    row-gap: 0.125rem;
    margin-block-start: 0.125rem;
    color: var(--color-dim);
    font-size: var(--text-xs);
  }

  .task-side {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .task-actions {
    display: flex;
    align-items: center;
  }

  /* Narrow columns: the actions float over the end of the title instead of reserving space.
     Their backdrop only appears when they do (hover, focus, running), so titles stay whole at rest. */
  .is-compact .task-actions {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0.25rem;
    padding-inline-start: 1.25rem;
    background: linear-gradient(to right, transparent, var(--row-bg) 1.25rem);
    border-radius: var(--radius-md);
    pointer-events: none;

    & > :global(*) {
      pointer-events: auto;
    }
  }

  @media (hover: hover) {
    .is-compact:not(:hover, :focus-within, :global(.running-laser)) .task-actions {
      background: none;
    }
  }

  .icon-button {
    display: grid;
    place-items: center;
    inline-size: 1.75rem;
    block-size: 1.75rem;
    border-radius: var(--radius-sm);
    color: var(--color-dim);

    &:hover {
      color: var(--color-bone);
      background: color-mix(in oklab, var(--color-bone) 7%, transparent);
    }
  }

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
