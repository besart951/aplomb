<script lang="ts">
  export interface BarRow {
    readonly key: string;
    readonly label: string;
    readonly icon?: string;
    readonly color: string;
    readonly value: number;
    readonly display: string;
  }

  const { rows, caption, empty }: { rows: readonly BarRow[]; caption: string; empty: string } = $props();
  const max = $derived(Math.max(1, ...rows.map((r) => r.value)));
</script>

<figure>
  <figcaption class="sr-only">{caption}</figcaption>
  {#if rows.length === 0}
    <p class="text-sm text-dim">{empty}</p>
  {/if}
  <ul class="flex flex-col gap-3">
    {#each rows as row, i (row.key)}
      <li class="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
        <span class="flex min-w-0 items-center gap-2">
          {#if row.icon}<span aria-hidden="true" style:color={row.color}>{row.icon}</span>{/if}
          <span class="truncate">{row.label}</span>
        </span>
        <span class="grow-x h-2 rounded-r-[4px]" style:--i={i} style:width={`${(row.value / max) * 100}%`} style:background={row.color} aria-hidden="true"></span>
        <span class="numerals text-ash">{row.display}</span>
      </li>
    {/each}
  </ul>
</figure>
