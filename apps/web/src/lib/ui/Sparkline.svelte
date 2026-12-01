<script lang="ts">
  const { values, color, label }: { values: readonly number[]; color: string; label: string } = $props();
  const width = 160;
  const height = 36;
  const max = $derived(Math.max(1, ...values));
  const points = $derived(
    values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * width},${height - 3 - (v / max) * (height - 6)}`).join(" "),
  );
</script>

<svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label={label}>
  <polyline {points} fill="none" stroke={color} stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
  {#if values.length > 0}
    {@const last = points.split(" ").at(-1)?.split(",") ?? ["0", "0"]}
    <circle cx={last[0]} cy={last[1]} r="2.5" fill={color} />
  {/if}
</svg>
