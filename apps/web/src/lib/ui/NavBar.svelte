<script lang="ts">
  import { page } from "$app/state";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import type { MessageKey } from "#lib/i18n/en.ts";
  import Logo from "./Logo.svelte";
  import SyncIndicator from "./SyncIndicator.svelte";
  import LanguageSwitcher from "./LanguageSwitcher.svelte";
  import HelpMenu from "./HelpMenu.svelte";
  import { ResponsiveNav } from "./ResponsiveNav.ts";

  const { onsearch, onshortcuts }: { onsearch: () => void; onshortcuts: () => void } = $props();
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
        class="site-menu menu-surface flex-col gap-1"
      >
        {#each links as link (link.href)}
          <li>
            <a
              href={link.href}
              aria-current={current(link.href) ? "page" : undefined}
              onclick={() => ResponsiveNav.closeMenu(list)}
              class="nav-link block rounded-sm px-3 py-1.5 text-sm whitespace-nowrap text-ash hover:text-bone aria-[current=page]:text-bone"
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
      <HelpMenu {onshortcuts} />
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

  /* Collapsed menu: the current page is a filled row. */
  .site-menu:not(:global(.is-wide *)) .nav-link[aria-current="page"] {
    background: var(--color-seam);
  }

  /* Wide: one underline that slides to the current page (Modern Web Guidance: anchor-positioned tab underline). */
  .nav-link[aria-current="page"] {
    anchor-name: --nav-current;
  }

  :global(.site-header.is-wide) .site-menu::before {
    content: "";
    position: absolute;
    position-anchor: --nav-current;
    inset-block-start: calc(anchor(self-end) + 1px);
    inset-inline-start: calc(anchor(self-start) + 0.75rem);
    inset-inline-end: calc(anchor(self-end) + 0.75rem);
    border-block-end: 2px solid var(--color-plumb);
    border-radius: 1px;
    pointer-events: none;

    @media (prefers-reduced-motion: no-preference) {
      transition: inset var(--duration-base) var(--ease-out);
    }
  }

  @supports not (position-anchor: --nav-current) {
    :global(.site-header.is-wide) .site-menu::before {
      content: none;
    }

    :global(.site-header.is-wide) .nav-link[aria-current="page"] {
      text-decoration: underline 2px var(--color-plumb);
      text-underline-offset: 8px;
    }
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
