<script lang="ts">
  import type { Task } from "@aplomb/core";
  import { flip } from "svelte/animate";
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
</script>

<ul data-zone={zone} data-zone-order={order} aria-label={label} class="flex min-h-10 flex-col gap-1.5">
  {#each tasks as task (task.id)}
    <li data-item={task.id} data-label={task.title} animate:flip={{ duration: reduced ? 0 : 180 }}>
      <TaskRow {task} {showAge} {compact} />
    </li>
  {/each}
</ul>
