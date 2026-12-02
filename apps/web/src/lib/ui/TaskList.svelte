<script lang="ts">
  import type { Task } from "@aplomb/core";
  import { flip } from "svelte/animate";
  import { fly } from "svelte/transition";
  import TaskRow from "./TaskRow.svelte";

  const {
    zone,
    order = 0,
    tasks,
    label,
    showAge = false,
    compact = false,
  }: {
    zone: string;
    order?: number;
    tasks: readonly Task[];
    label: string;
    showAge?: boolean;
    compact?: boolean;
  } = $props();

  const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Items settle with FLIP, except the one just dropped: the board animates its own landing. */
  function settle(node: HTMLElement, rects: { from: DOMRect; to: DOMRect }) {
    if (reduced || node.dataset["landing"] !== undefined) return { duration: 0 };
    return flip(node, rects, { duration: 200, easing: (t: number) => 1 - (1 - t) ** 3 });
  }
</script>

<ul data-zone={zone} data-zone-order={order} aria-label={label} class="flex min-h-10 flex-col gap-1.5">
  {#each tasks as task (task.id)}
    <li
      data-item={task.id}
      data-label={task.title}
      data-done={task.isDone() ? "" : undefined}
      animate:settle
      in:fly={{ y: reduced ? 0 : -6, duration: reduced ? 0 : 220 }}
      out:fly={{ x: reduced ? 0 : 12, duration: reduced ? 0 : 160 }}
    >
      <TaskRow {task} {showAge} {compact} />
    </li>
  {/each}
</ul>
