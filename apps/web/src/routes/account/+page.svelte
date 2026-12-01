<script lang="ts">
  import { goto } from "$app/navigation";
  import { RuntimeContext } from "#lib/runtime/context.ts";

  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);
  let mode = $state<"signIn" | "signUp">("signIn");
  let name = $state("");
  let email = $state("");
  let password = $state("");
  let error = $state("");
  let busy = $state(false);

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    busy = true;
    error = "";
    const result =
      mode === "signIn"
        ? await rt.app.auth.signIn({ email, password })
        : await rt.app.auth.signUp({ email, password, name });
    busy = false;
    if (!result.ok) {
      error = t(mode === "signIn" ? "auth.failed" : "auth.signUpFailed", { message: result.error.message });
      return;
    }
    if (result.value.reload) location.assign("/");
    else void goto("/");
  }

  async function signOut(): Promise<void> {
    await rt.app.auth.signOut();
    location.assign("/");
  }
</script>

<svelte:head><title>{t("settings.account")} · Aplomb</title></svelte:head>

<div class="mx-auto max-w-sm">
  <h1 class="text-2xl">{t("auth.title")}</h1>
  {#if rt.user}
    <p class="mt-3 text-ash">{t("auth.signedInAs", { email: rt.user.email })}</p>
    <p class="mt-1 text-sm text-dim">{t(`sync.${rt.syncStatus}`)}</p>
    <button type="button" onclick={signOut} class="mt-6 rounded-md border border-seam px-4 py-2 text-sm text-alert hover:bg-raised">
      {t("settings.signOut")}
    </button>
  {:else}
    <p class="mt-3 text-ash">{t("auth.intro")}</p>
    <form onsubmit={submit} class="mt-6 flex flex-col gap-3">
      {#if mode === "signUp"}
        <label class="flex flex-col gap-1 text-sm">
          {t("auth.name")}
          <input bind:value={name} autocomplete="name" class="field" />
        </label>
      {/if}
      <label class="flex flex-col gap-1 text-sm">
        {t("auth.email")}
        <input type="email" bind:value={email} required autocomplete="email" class="field" />
      </label>
      <label class="flex flex-col gap-1 text-sm">
        {t("auth.password")}
        <input
          type="password"
          bind:value={password}
          required
          minlength="10"
          autocomplete={mode === "signIn" ? "current-password" : "new-password"}
          class="field"
        />
      </label>
      <p role="alert" class="min-h-5 text-sm text-alert">{error}</p>
      <button disabled={busy} class="rounded-md bg-plumb px-4 py-2 font-medium text-ink disabled:opacity-60">
        {mode === "signIn" ? t("auth.signIn") : t("auth.signUp")}
      </button>
      <button type="button" onclick={() => (mode = mode === "signIn" ? "signUp" : "signIn")} class="text-sm text-ash hover:text-bone">
        {mode === "signIn" ? t("auth.switchToSignUp") : t("auth.switchToSignIn")}
      </button>
    </form>
  {/if}
</div>
