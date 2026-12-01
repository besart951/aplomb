<script lang="ts">
  import { ThemeChoice } from "#lib/runtime/ThemeController.svelte.ts";
  import { RuntimeContext } from "#lib/runtime/context.ts";

  const rt = RuntimeContext.get();
  const dark = $derived(rt.theme.resolved === ThemeChoice.Dark);
  const label = $derived(dark ? rt.i18n.t("theme.toLight") : rt.i18n.t("theme.toDark"));

  /** Cross-fades the whole page while the colours switch. */
  function toggle(): void {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      rt.theme.toggle();
      return;
    }
    doc.startViewTransition(() => rt.theme.toggle());
  }
</script>

<button
  type="button"
  onclick={toggle}
  aria-label={label}
  title={label}
  class="grid size-8 place-items-center rounded-full text-ash hover:bg-raised hover:text-bone"
>
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    {#if dark}
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
    {:else}
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    {/if}
  </svg>
</button>
