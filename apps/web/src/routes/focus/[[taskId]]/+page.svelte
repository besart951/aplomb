<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { FocusStateKind } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { FocusView } from "#lib/views/FocusView.svelte.ts";
  import QuestBadge from "#lib/ui/QuestBadge.svelte";
  import RichTextEditor from "#lib/ui/RichTextEditor.svelte";
  import { QuestColors } from "#lib/ui/QuestColors.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const view = new FocusView(rt, () => page.params["taskId"]);
  const color = $derived(view.quest?.color.value ?? QuestColors.NEUTRAL);
  const running = $derived(view.timer?.state === FocusStateKind.Running);

  let primary = $state<HTMLButtonElement>();

  /** A short ring around the primary button confirms that the timer started. */
  $effect(() => {
    if (!running || !primary || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    primary.animate(
      [
        { boxShadow: "0 0 0 0 color-mix(in oklab, var(--color-plumb) 55%, transparent)" },
        { boxShadow: "0 0 0 12px transparent" },
      ],
      { duration: 600, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  });

  function go(next: string | undefined): void {
    void goto(next ? `/focus/${encodeURIComponent(next)}` : "/focus", { replaceState: true });
  }

  function keys(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, [contenteditable=true], button, select")) return;
    if (event.key === " ") {
      event.preventDefault();
      view.press();
    }
  }
</script>

<svelte:head><title>{view.task?.title ?? t("nav.focus")} · Aplomb</title></svelte:head>
<svelte:window onkeydown={keys} />

<div class="flex min-h-dvh flex-col">
  <header class="flex items-center justify-between px-5 py-4">
    <a href="/" class="flex items-center gap-2 rounded-sm px-2 py-1 text-sm text-ash hover:text-bone">
      <span aria-hidden="true">←</span> {t("focus.back")}
    </a>
    {#if view.task}
      <p class="flex items-center gap-2 text-sm text-ash">
        <span class={["size-2 rounded-full", running ? "bg-plumb" : "bg-dim"]} aria-hidden="true"></span>
        {t("nav.focus")}{#if view.quest}<span class="text-dim">/</span><span style:color={color}>{view.quest.title}</span>{/if}
      </p>
    {/if}
  </header>

  {#if view.task && view.timer}
    <section class="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-5 pb-16" aria-labelledby="focus-task">
      {#if view.mustDone}
        <p class="mb-6 rounded-md border border-seam px-4 py-2 text-sm text-ash">{t("focus.mustDone")}</p>
      {/if}

      <div class="flex flex-col items-center">
        <QuestBadge quest={view.quest} size="lg" />
        <span class="h-10 w-px" style:background={`color-mix(in oklab, ${color} 60%, transparent)`} aria-hidden="true"></span>
        <h1 id="focus-task" class="my-3 max-w-xl text-center text-3xl sm:text-4xl">{view.task.title}</h1>
        <span class="h-10 w-px bg-seam" aria-hidden="true"></span>
      </div>

      <div class="flex flex-col items-center">
        <p class="numerals text-timer leading-none font-medium tracking-tight" aria-live="off">
          {view.timer.elapsed.toStopwatch()}
        </p>
        <p class="mt-2 text-sm text-ash" role="status">{t(FocusView.statusKey(view.timer.state))}</p>
        {#if view.task.isDone()}
          <p class="mt-1 flex items-center gap-1.5 text-sm text-success">
            <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6.5l2.5 2.5L10 3.5" /></svg>
            {t("focus.finished")}
          </p>
        {/if}
        <svg viewBox="16 22 32 38" width="22" height="26" aria-hidden="true" class={["mt-3", running && "plumb-swing"]}>
          <line x1="32" y1="22" x2="32" y2="27" stroke="var(--color-plumb)" stroke-width="2" />
          <path
            d="M32 26 L42 37 Q42 44 37 48 L32 56 L27 48 Q22 44 22 37 Z"
            fill={running ? "var(--color-plumb)" : "var(--color-seam)"}
            class="transition-[fill] duration-300"
          />
        </svg>
      </div>

      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <button
          bind:this={primary}
          type="button"
          onclick={() => view.press()}
          class="min-w-36 rounded-md bg-plumb px-6 py-3 font-medium text-ink hover:bg-plumb-deep"
        >
          {t(FocusView.actionKey(view.timer.action))}
        </button>
        {#if view.task.isDone()}
          <button type="button" onclick={() => view.reopen()} class="min-w-36 rounded-md border border-seam px-6 py-3 hover:bg-raised">
            {t("focus.reopen")}
          </button>
        {:else}
          <button type="button" onclick={() => go(view.complete())} class="min-w-36 rounded-md border border-seam px-6 py-3 hover:bg-raised">
            {t("focus.complete")}
          </button>
          <button type="button" onclick={() => go(view.later())} class="rounded-md px-4 py-3 text-ash hover:text-bone">
            {t("focus.later")}
          </button>
        {/if}
      </div>

      <section class="mt-12 w-full" aria-label={t("focus.notes")}>
        {#key view.task.id}
          <RichTextEditor html={view.note} onchange={(html) => view.saveNote(html)} />
        {/key}
      </section>
    </section>
  {:else}
    <section class="flex flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 class="text-2xl">{t("focus.empty")}</h1>
      <a href="/plan" class="rounded-md bg-plumb px-5 py-2.5 font-medium text-ink">{t("focus.emptyAction")}</a>
    </section>
  {/if}
</div>
