<script lang="ts">
  import { page } from "$app/state";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import type { MessageKey } from "#lib/i18n/en.ts";
  import Logo from "./Logo.svelte";
  import SyncIndicator from "./SyncIndicator.svelte";
  import ThemeToggle from "./ThemeToggle.svelte";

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

  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  const current = (href: string) => (href === "/" ? page.url.pathname === "/" : page.url.pathname.startsWith(href));
  const initials = $derived((rt.user?.name || rt.user?.email || "").slice(0, 1).toUpperCase());
</script>

<header class="sticky top-0 z-30 border-b border-seam bg-ink/90 backdrop-blur">
  <div class="mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 sm:px-6">
    <a href="/" class="shrink-0 rounded-sm"><Logo /></a>
    <nav aria-label={t("nav.main")} class="min-w-0 flex-1 overflow-x-auto">
      <ul class="flex items-center gap-1">
        {#each links as link (link.href)}
          <li>
            <a
              href={link.href}
              aria-current={current(link.href) ? "page" : undefined}
              class="block rounded-sm px-3 py-1.5 text-sm whitespace-nowrap text-ash hover:text-bone aria-[current=page]:bg-raised aria-[current=page]:text-bone"
            >
              {t(link.key)}
            </a>
          </li>
        {/each}
      </ul>
    </nav>
    <button
      type="button"
      onclick={onsearch}
      class="hidden items-center gap-6 rounded-md border border-seam px-3 py-1.5 text-sm text-dim hover:text-ash md:flex"
    >
      {t("nav.search")}
      <kbd class="font-sans text-xs text-dim">{isMac ? "⌘K" : "Ctrl K"}</kbd>
    </button>
    <SyncIndicator />
    <ThemeToggle />
    <a
      href="/settings"
      class="grid size-8 place-items-center rounded-full bg-raised text-sm font-medium"
      title={t("nav.settings")}
    >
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
</header>
