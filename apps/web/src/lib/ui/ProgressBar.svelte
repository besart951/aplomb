<script lang="ts">
  const { value, max, label }: { value: number; max: number; label: string } = $props();
  const ratio = $derived(max <= 0 ? 0 : Math.min(1, value / max));
</script>

<div
  role="progressbar"
  aria-label={label}
  aria-valuemin={0}
  aria-valuemax={Math.round(max)}
  aria-valuenow={Math.round(Math.min(value, max))}
  class="h-1.5 w-full overflow-hidden rounded-full bg-seam"
>
  <div
    class="h-full rounded-full bg-plumb transition-[width] duration-500 ease-[var(--ease-out)] motion-reduce:transition-none"
    style:width={`${ratio * 100}%`}
  ></div>
</div>
