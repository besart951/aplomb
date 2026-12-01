<script lang="ts">
  import { ExhaustiveCheck, Locale } from "@aplomb/core";

  /** Decorative flag for a language option (the option's text carries the meaning). */
  const { locale, size = 18 }: { locale: Locale; size?: number } = $props();
  const id = $props.id();
</script>

{#if locale === Locale.DeCh}
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" class="shrink-0 rounded-[3px]">
    <rect width="32" height="32" fill="#da291c" />
    <rect x="13" y="6" width="6" height="20" fill="#fff" />
    <rect x="6" y="13" width="20" height="6" fill="#fff" />
  </svg>
{:else if locale === Locale.En}
  <svg viewBox="0 0 60 30" width={size * 1.5} height={size * 0.75 + 1} aria-hidden="true" class="shrink-0 rounded-[3px]">
    <clipPath id={`${id}-s`}><path d="M0,0 v30 h60 v-30 z" /></clipPath>
    <clipPath id={`${id}-t`}><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
    <g clip-path={`url(#${id}-s)`}>
      <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clip-path={`url(#${id}-t)`} stroke="#c8102e" stroke-width="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#c8102e" stroke-width="6" />
    </g>
  </svg>
{:else}
  {ExhaustiveCheck.never(locale)}
{/if}
