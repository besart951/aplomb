<script lang="ts">
  import { Locales, type Locale } from "@aplomb/core";
  import { LanguageNames } from "#lib/i18n/LanguageNames.ts";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import Flag from "./Flag.svelte";

  const rt = RuntimeContext.get();
  const current = $derived(rt.i18n.locale);

  const name = LanguageNames.native;
  const short = LanguageNames.short;

  function choose(locale: Locale): void {
    document.getElementById("language-menu")?.hidePopover();
    rt.ws.settings.update({ locale });
  }
</script>

<button
  type="button"
  popovertarget="language-menu"
  style:anchor-name="--language"
  class="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-ash hover:bg-raised hover:text-bone"
  aria-label={`${rt.i18n.t("settings.language")}: ${name(current)}`}
  title={rt.i18n.t("settings.language")}
>
  <Flag locale={current} size={14} />
  <span aria-hidden="true">{short(current)}</span>
</button>

<div id="language-menu" popover class="language-menu m-0 min-w-52 rounded-md border border-seam bg-raised p-1 text-sm text-bone shadow-xl">
  <ul>
    {#each Locales.ALL as locale (locale)}
      <li>
        <button type="button" class="menu-item" lang={locale} aria-pressed={locale === current} onclick={() => choose(locale)}>
          <Flag {locale} size={14} />
          {name(locale)}
        </button>
      </li>
    {/each}
  </ul>
</div>

<style>
  .language-menu {
    position-anchor: --language;
    position-area: block-end span-inline-start;
    position-try-fallbacks: flip-inline;
    margin-block-start: 4px;
    transform-origin: top right;
  }
</style>
