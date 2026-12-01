<script lang="ts">
  import type { DaySlice } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { QuestColors } from "./QuestColors.ts";

  const {
    slices,
    startHour,
    endHour,
    showNow = false,
    hourHeight = 44,
    labels = true,
    onselect,
  }: {
    slices: readonly DaySlice[];
    startHour: number;
    endHour: number;
    showNow?: boolean;
    hourHeight?: number;
    labels?: boolean;
    onselect?: (slice: DaySlice) => void;
  } = $props();

  const rt = RuntimeContext.get();
  const calendar = rt.ws.context.calendar;
  const hours = $derived(Array.from({ length: Math.max(1, endHour - startHour) + 1 }, (_, i) => startHour + i));
  const px = (minuteOfDay: number) => ((minuteOfDay - startHour * 60) / 60) * hourHeight;
  const total = $derived((endHour - startHour) * hourHeight);

  function color(slice: DaySlice): string {
    if (!slice.questId) return QuestColors.NEUTRAL;
    return rt.ws.quests.get(slice.questId)?.color.value ?? QuestColors.NEUTRAL;
  }

  function title(slice: DaySlice): string {
    return rt.ws.tasks.get(slice.entry.taskId)?.title ?? "—";
  }

  function geometry(slice: DaySlice): { top: number; height: number } {
    const start = calendar.minuteOfDay(slice.startMs);
    const end = start + slice.duration.minutes;
    const top = Math.max(0, px(start));
    const bottom = Math.min(total, px(end));
    return { top, height: Math.max(6, bottom - top) };
  }

  const nowTop = $derived(px(calendar.minuteOfDay(rt.now)));
</script>

<div class="relative" style:height={`${total}px`}>
  {#each hours as hour (hour)}
    <div class="absolute inset-x-0 flex items-start gap-2" style:top={`${(hour - startHour) * hourHeight}px`}>
      {#if labels}
        <span class="numerals -mt-2 w-10 shrink-0 text-right text-xs text-dim">{String(hour).padStart(2, "0")}:00</span>
      {/if}
      <span class="mt-0 h-px flex-1 bg-seam/70"></span>
    </div>
  {/each}

  <ol class={["absolute inset-y-0 right-0", labels ? "left-12" : "left-0"]}>
    {#each slices as slice (slice.entry.id + slice.startMs)}
      {@const g = geometry(slice)}
      {@const c = color(slice)}
      <li class="absolute inset-x-1" style:top={`${g.top}px`} style:height={`${g.height}px`}>
        <button
          type="button"
          disabled={!onselect || slice.entry.isRunning()}
          onclick={() => onselect?.(slice)}
          class="flex h-full w-full flex-col overflow-hidden rounded-sm border-l-2 px-2 py-0.5 text-left text-xs enabled:hover:brightness-125"
          style:border-color={c}
          style:background={`color-mix(in oklab, ${c} 22%, var(--color-slate))`}
        >
          <span class="truncate font-medium">{title(slice)}</span>
          {#if g.height >= 30}
            <span class="numerals text-[0.6875rem] text-ash">
              {rt.i18n.time(slice.startMs)} – {rt.i18n.time(slice.endMs)} ({slice.duration.toHoursMinutes()})
            </span>
          {/if}
        </button>
      </li>
    {/each}
  </ol>

  {#if showNow && nowTop >= 0 && nowTop <= total}
    <div class={["pointer-events-none absolute right-0 flex items-center", labels ? "left-12" : "left-0"]} style:top={`${nowTop}px`} aria-hidden="true">
      <span class="-ml-1 size-2 rounded-full bg-plumb"></span>
      <span class="h-px flex-1 bg-plumb"></span>
    </div>
  {/if}
</div>
