<script lang="ts">
  const { wordmark = true }: { wordmark?: boolean } = $props();
</script>

<span class="inline-flex items-center gap-2">
  <svg viewBox="16 4 32 56" width="14" height="24" aria-hidden="true">
    <line x1="32" y1="9" x2="32" y2="27" stroke="var(--color-plumb)" stroke-width="3" stroke-linecap="round" />
    <path d="M32 26 L42 37 Q42 44 37 48 L32 56 L27 48 Q22 44 22 37 Z" fill="var(--color-plumb)" />
    <circle cx="32" cy="9" r="3" fill="var(--color-bone)" />
  </svg>
  {#if wordmark}
    <span class="font-display text-lg font-semibold tracking-tight">aplomb</span>
  {:else}
    <span class="sr-only">Aplomb</span>
  {/if}
</span>
