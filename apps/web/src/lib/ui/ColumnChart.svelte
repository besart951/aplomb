<script lang="ts">
  export interface Column {
    readonly key: string;
    readonly label: string;
    readonly value: number;
    readonly display: string;
    readonly highlight?: boolean;
  }

  const {
    columns,
    caption,
    target = null,
    targetLabel = "",
    height = 180,
  }: { columns: readonly Column[]; caption: string; target?: number | null; targetLabel?: string; height?: number } = $props();

  const width = 560;
  const top = 22;
  const bottom = 24;
  const plot = $derived(height - top - bottom);
  const max = $derived(Math.max(1, target ?? 0, ...columns.map((c) => c.value)) * 1.08);
  const band = $derived(width / Math.max(1, columns.length));
  const bar = $derived(Math.min(24, band * 0.5));
  const y = (v: number) => top + plot - (v / max) * plot;
  let hover = $state<number | null>(null);
  const hovered = $derived(hover === null ? undefined : columns[hover]);

  /** Column path with a 4px rounded data end and a square baseline. */
  function path(x: number, v: number): string {
    const h = Math.max(0, (v / max) * plot);
    if (h < 0.5) return "";
    const r = Math.min(4, h, bar / 2);
    const base = top + plot;
    const yt = base - h;
    return `M${x},${base} V${yt + r} Q${x},${yt} ${x + r},${yt} H${x + bar - r} Q${x + bar},${yt} ${x + bar},${yt + r} V${base} Z`;
  }
</script>

<figure class="relative">
  <svg viewBox={`0 0 ${width} ${height}`} class="w-full" role="img" aria-label={caption}>
    <line x1="0" x2={width} y1={top + plot} y2={top + plot} stroke="var(--color-seam)" stroke-width="1" />
    {#if target !== null && target > 0}
      <line x1="0" x2={width} y1={y(target)} y2={y(target)} stroke="var(--color-ash)" stroke-width="1" stroke-dasharray="4 4" />
      <text x={width} y={y(target) - 4} text-anchor="end" class="fill-ash text-[11px]">{targetLabel}</text>
    {/if}
    {#each columns as c, i (c.key)}
      {@const x = i * band + (band - bar) / 2}
      <g
        role="presentation"
        onpointerenter={() => (hover = i)}
        onpointerleave={() => (hover = null)}
      >
        <rect x={i * band} y={top} width={band} height={plot} fill="transparent" />
        <path class="grow-y" style:--i={i} d={path(x, c.value)} fill={c.highlight ? "var(--color-plumb)" : "color-mix(in oklab, var(--color-bone) 55%, var(--color-slate))"} />
        <text x={x + bar / 2} y={y(c.value) - 6} text-anchor="middle" class="numerals fill-bone text-[11px]">{c.display}</text>
        <text x={x + bar / 2} y={height - 6} text-anchor="middle" class={["text-[11px]", c.highlight ? "fill-bone" : "fill-ash"]}>{c.label}</text>
      </g>
    {/each}
  </svg>
  {#if hovered && hover !== null}
    {@const c = hovered}
    <div
      class="pointer-events-none absolute top-0 -translate-x-1/2 rounded-sm border border-seam bg-raised px-2 py-1 text-xs whitespace-nowrap"
      style:left={`${((hover + 0.5) / columns.length) * 100}%`}
    >
      {c.label}: <span class="numerals">{c.display}</span>
    </div>
  {/if}
  <table class="sr-only">
    <caption>{caption}</caption>
    <tbody>
      {#each columns as c (c.key)}<tr><th scope="row">{c.label}</th><td>{c.display}</td></tr>{/each}
    </tbody>
  </table>
</figure>
