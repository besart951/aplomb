<script lang="ts">
  import { Locale, Locales, type SettingsSnapshot, type Weekday } from "@aplomb/core";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import { LanguageNames } from "#lib/i18n/LanguageNames.ts";
  import { ThemeChoice } from "#lib/runtime/ThemeController.svelte.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  const settings = $derived(rt.read(() => rt.ws.settings.current()));
  const weekdays: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];
  let status = $state("");
  let server = $state(rt.server.value);

  function update(changes: Partial<Omit<SettingsSnapshot, "id">>): void {
    rt.ws.settings.update(changes);
    status = t("settings.saved");
  }

  function toggleDay(day: Weekday): void {
    const days = settings.workdays.includes(day) ? settings.workdays.filter((d) => d !== day) : [...settings.workdays, day];
    if (days.length > 0) update({ workdays: [...days].sort() });
  }

  const number = (event: Event) => Number((event.currentTarget as HTMLInputElement).value);

  function saveServer(event: SubmitEvent): void {
    event.preventDefault();
    rt.server.set(server);
    location.reload();
  }
</script>

<svelte:head><title>{t("settings.title")} · Aplomb</title></svelte:head>

<div class="mx-auto max-w-xl">
  <h1 class="text-2xl">{t("settings.title")}</h1>
  <p role="status" class="mt-1 min-h-5 text-sm text-ash">{status}</p>

  <div class="mt-4 flex flex-col gap-6">
    <label class="flex flex-col gap-1 text-sm">
      {t("settings.language")}
      <select value={settings.locale} onchange={(e) => update({ locale: e.currentTarget.value as Locale })} class="field w-48">
        {#each Locales.ALL as locale (locale)}
          <option value={locale} lang={locale}>{LanguageNames.native(locale)}</option>
        {/each}
      </select>
    </label>

    <fieldset class="text-sm">
      <legend class="mb-2">{t("theme.label")}</legend>
      <div class="tab-track inline-flex gap-1 border-b border-seam">
        {#each [ThemeChoice.System, ThemeChoice.Light, ThemeChoice.Dark] as choice (choice)}
          <label class="cursor-pointer rounded-sm px-3 py-1.5 text-ash hover:text-bone has-checked:text-bone has-focus-visible:outline-2 has-focus-visible:outline-plumb">
            <input type="radio" name="theme" value={choice} checked={rt.theme.choice === choice} onchange={() => rt.theme.set(choice)} class="sr-only" />
            {choice === ThemeChoice.System
              ? t("theme.systemCurrent", {
                  scheme: (rt.theme.systemDark ? t("theme.dark") : t("theme.light")).toLocaleLowerCase(rt.i18n.locale),
                })
              : choice === ThemeChoice.Light
                ? t("theme.light")
                : t("theme.dark")}
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset class="text-sm">
      <legend class="mb-2">{t("settings.workdays")}</legend>
      <div class="flex flex-wrap gap-1">
        {#each weekdays as day (day)}
          <button
            type="button"
            aria-pressed={settings.workdays.includes(day)}
            onclick={() => toggleDay(day)}
            class="rounded-sm border border-seam px-3 py-1.5 text-ash hover:text-bone aria-pressed:border-dim aria-pressed:bg-raised aria-pressed:text-bone"
          >
            {t(`weekday.short.${day}`)}
          </button>
        {/each}
      </div>
    </fieldset>

    <fieldset class="text-sm">
      <legend class="mb-2">{t("settings.dayRange")}</legend>
      <div class="flex items-center gap-2">
        <input type="number" min="0" max="23" value={settings.dayStartHour} onchange={(e) => update({ dayStartHour: number(e) })} aria-label={t("calendar.start")} class="field w-20" />
        <span aria-hidden="true">–</span>
        <input type="number" min="1" max="24" value={settings.dayEndHour} onchange={(e) => update({ dayEndHour: number(e) })} aria-label={t("calendar.end")} class="field w-20" />
      </div>
    </fieldset>

    <label class="flex flex-col gap-1 text-sm">
      {t("settings.maxQuests")}
      <input type="number" min="1" max="5" value={settings.maxActiveQuests} onchange={(e) => update({ maxActiveQuests: number(e) })} class="field w-24" />
    </label>

    <label class="flex flex-col gap-1 text-sm">
      {t("settings.idle")}
      <input type="number" min="15" max="600" step="15" value={settings.idlePrompt.minutes} onchange={(e) => update({ idlePromptMinutes: number(e) })} class="field w-24" />
    </label>

    <label class="flex flex-col gap-1 text-sm">
      {t("settings.dailyTarget")}
      <input
        type="number"
        min="0"
        max="24"
        step="0.5"
        value={settings.toSnapshot().dailyTargetMinutes === null ? "" : (settings.toSnapshot().dailyTargetMinutes ?? 0) / 60}
        onchange={(e) => {
          const raw = e.currentTarget.value;
          update({ dailyTargetMinutes: raw === "" ? null : Math.round(Number(raw) * 60) });
        }}
        class="field w-24"
      />
    </label>

    <form onsubmit={saveServer} class="flex flex-col gap-1 text-sm">
      <label for="server">{t("settings.server")}</label>
      <div class="flex gap-2">
        <input id="server" type="url" bind:value={server} class="field flex-1" />
        <button class="rounded-md border border-seam px-3 text-sm hover:bg-raised">{t("common.save")}</button>
      </div>
    </form>

    <section class="border-t border-seam pt-6">
      <h2 class="text-lg">{t("settings.account")}</h2>
      <p class="mt-1 text-sm text-ash">
        {rt.user ? t("auth.signedInAs", { email: rt.user.email }) : t("sync.signedOut")}
      </p>
      <a href="/account" class="mt-3 inline-block rounded-md border border-seam px-4 py-2 text-sm hover:bg-raised">
        {rt.user ? t("settings.account") : t("auth.signIn")}
      </a>
    </section>
  </div>
</div>
