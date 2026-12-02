<script lang="ts">
  import { page } from "$app/state";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import type { MessageKey } from "#lib/i18n/en.ts";
  import Logo from "./Logo.svelte";
  import SyncIndicator from "./SyncIndicator.svelte";
  import LanguageSwitcher from "./LanguageSwitcher.svelte";
  import { ResponsiveNav } from "./ResponsiveNav.ts";

  const { onsearch }: { onsearch: () => void } = $props();
  const rt = RuntimeContext.get();
  const t = (key: MessageKey) => rt.i18n.t(key);

  const links: readonly { href: string; key: MessageKey }[] = [
    { href: "/", key: "nav.home" },
    { href: "/plan", key: "nav.plan" },
    { href: "/calendar", key: "nav.calendar" },
    { href: "/focus", key: "nav.focus" },
    { href: "/quests", key: "nav.quests" },
    { href: "/review", key: "nav.review" },
  ];

  let list = $state<HTMLUListElement>();
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  const current = (href: string) => (href === "/" ? page.url.pathname === "/" : page.url.pathname.startsWith(href));
  const initials = $derived((rt.user?.name || rt.user?.email || "").slice(0, 1).toUpperCase());
</script>

<header class="site-header sticky top-0 z-30 border-b border-seam bg-ink/90 backdrop-blur" use:ResponsiveNav.attach>
  <div data-nav-row class="header-inner mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
    <a href="/" class="shrink-0 rounded-sm"><Logo /></a>

    <nav aria-label={t("nav.main")} class="site-nav flex min-w-0 flex-1 items-center">
      <button
        type="button"
        popovertarget="site-menu"
        aria-controls="site-menu"
        class="menu-button flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-ash hover:bg-raised hover:text-bone"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <path d="M2 4h12M2 8h12M2 12h12" />
        </svg>
        <span>{t("nav.menu")}</span>
      </button>
      <ul
        bind:this={list}
        id="site-menu"
        data-nav-list
        popover="auto"
        class="site-menu m-0 flex-col gap-1 rounded-md border border-seam bg-raised p-1"
      >
        {#each links as link (link.href)}
          <li>
            <a
              href={link.href}
              aria-current={current(link.href) ? "page" : undefined}
              onclick={() => ResponsiveNav.closeMenu(list)}
              class="block rounded-sm px-3 py-1.5 text-sm whitespace-nowrap text-ash hover:text-bone aria-[current=page]:bg-seam aria-[current=page]:text-bone aria-[current=page]:underline aria-[current=page]:decoration-plumb aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-[6px]"
            >
              {t(link.key)}
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    <div class="flex shrink-0 items-center gap-1">
      <button
        type="button"
        onclick={onsearch}
        class="hover-scope flex items-center gap-4 rounded-md border border-seam px-2.5 py-1.5 text-sm text-dim hover:text-ash"
        aria-label={t("nav.search")}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" stroke-linecap="round" /></svg>
        <span class="search-label" aria-hidden="true">{t("nav.search")}</span>
        <kbd class="search-label hover-reveal font-sans text-xs text-dim" aria-hidden="true">{isMac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      <LanguageSwitcher />
      <SyncIndicator />
      <a href="/settings" class="grid size-8 place-items-center rounded-full bg-raised text-sm font-medium" title={t("nav.settings")}>
        {#if initials}
          <span aria-hidden="true">{initials}</span>
        {:else}
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="currentColor" class="text-ash">
            <circle cx="8" cy="5" r="3" /><path d="M2 15c0-3.3 2.7-5 6-5s6 1.7 6 5z" />
          </svg>
        {/if}
        <span class="sr-only">{t("nav.settings")}</span>
      </a>
    </div>
  </div>
</header>

<style>
  .header-inner > :global(*) {
    flex-shrink: 0;
  }

  .site-nav {
    flex-shrink: 1;
  }

  /* Collapsed (default, also without script): list is a popover below the menu button */
  .menu-button {
    anchor-name: --menu-button;
  }

  .site-menu {
    position: fixed;
    inset: auto;
    inset-block-start: anchor(--menu-button bottom);
    inset-inline-start: anchor(--menu-button left);
    inline-size: min(80dvw, 18rem);
    max-block-size: calc(100dvh - 6rem);
    margin-block-start: 0.5rem;
    overflow: auto;
    transform-origin: top left;
  }

  .site-menu:is(:popover-open, :global(.\:popover-open)) {
    display: flex;
  }

  /* Wide: the same list inline in the header row */
  :global(.site-header.is-wide) .menu-button {
    display: none;
  }

  :global(.site-header.is-wide) .site-menu {
    position: static;
    display: flex;
    flex-direction: row;
    inline-size: auto;
    max-block-size: none;
    overflow: visible;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    opacity: 1;
    scale: 1;
    translate: 0 0;
  }

  :global(.site-header.is-wide) .site-menu a[aria-current="page"] {
    text-decoration-color: var(--color-plumb);
  }

  :global(.site-header.is-measuring) :global(*) {
    transition: none !important;
  }

  /* Search label only when there is room */
  @media (width < 64rem) {
    .search-label {
      display: none;
    }
  }

  @supports not (inset-block-start: anchor(--a bottom)) {
    .site-menu {
      inset-block-start: 3.5rem;
      inset-inline-start: 1rem;
    }
  }
</style>
