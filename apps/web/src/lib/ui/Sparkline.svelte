<script lang="ts">
  const { values, color, label }: { values: readonly number[]; color: string; label: string } = $props();
  const width = 160;
  const height = 36;
  const max = $derived(Math.max(1, ...values));
  const coords = $derived(
    values.map((v, i) => ({ x: (i / Math.max(1, values.length - 1)) * width, y: height - 3 - (v / max) * (height - 6) })),
  );
  const points = $derived(coords.map((c) => `${c.x},${c.y}`).join(" "));
  const last = $derived(coords.at(-1));
</script>

<!-- The line stretches with the card; the end dot is HTML so it stays round. -->
<div class="relative" role="img" aria-label={label}>
  <svg viewBox={`0 0 ${width} ${height}`} width="100%" {height} preserveAspectRatio="none" aria-hidden="true" class="spark block">
    <polyline {points} fill="none" stroke={color} stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
  </svg>
  {#if last}
    <span
      class="absolute size-1.5 -translate-1/2 rounded-full"
      style:left={`${(last.x / width) * 100}%`}
      style:top={`${last.y}px`}
      style:background={color}
      aria-hidden="true"
    ></span>
  {/if}
</div>

<style>
  @media (prefers-reduced-motion: no-preference) {
    /* The line draws itself once, left to right (clip-path: the stroke keeps a constant width). */
    .spark {
      animation: draw 700ms var(--ease-out) both;
    }
  }

  @keyframes draw {
    from {
      clip-path: inset(0 100% 0 0);
    }
    to {
      clip-path: inset(0 0 0 0);
    }
  }
</style>
