<script lang="ts">
  const { value, max, label }: { value: number; max: number; label: string } = $props();
  const safeMax = $derived(Math.max(1, Math.round(max)));
</script>

<!-- Native <progress> (Modern Web Guidance: progress); the fill animates when the value changes. -->
<progress class="bar" aria-label={label} max={safeMax} value={Math.min(Math.round(value), safeMax)}></progress>

<style>
  .bar {
    --radius: 1e5px;
    appearance: none;
    display: block;
    inline-size: 100%;
    block-size: 0.375rem;
    border: 0 solid;
    border-radius: var(--radius);
    overflow: clip;
    background: var(--color-seam);
  }

  .bar::-webkit-progress-bar {
    background: transparent;
  }

  .bar::-webkit-progress-value {
    background: var(--color-plumb);
    border-radius: var(--radius);
    transition: inline-size 0.5s var(--ease-out);
  }

  .bar::-moz-progress-bar {
    background: var(--color-plumb);
    border-radius: var(--radius);
  }

  @media (forced-colors: active) {
    .bar {
      border: 1px solid CanvasText;
    }
  }
</style>
