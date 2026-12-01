<script lang="ts">
  import { FeedbackKind, type Message, type RoadmapItem } from "@aplomb/client";
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import Modal from "./Modal.svelte";

  const { onshortcuts }: { onshortcuts: () => void } = $props();
  const rt = RuntimeContext.get();
  const t = rt.i18n.t.bind(rt.i18n);

  let formModal = $state<Modal>();
  let roadmapModal = $state<Modal>();
  let messagesModal = $state<Modal>();
  let kind = $state<FeedbackKind>(FeedbackKind.Bug);
  let subject = $state("");
  let details = $state("");
  let status = $state("");
  let roadmap = $state<RoadmapItem[]>([]);
  let messages = $state<Message[]>([]);

  function hideMenu(): void {
    document.getElementById("help-menu")?.hidePopover();
  }

  function openForm(next: FeedbackKind): void {
    hideMenu();
    kind = next;
    subject = "";
    details = "";
    status = "";
    formModal?.open();
  }

  async function openRoadmap(): Promise<void> {
    hideMenu();
    roadmapModal?.open();
    const result = await rt.app.feedback.roadmap();
    if (result.ok) roadmap = result.value;
  }

  async function openMessages(): Promise<void> {
    hideMenu();
    kind = FeedbackKind.Message;
    details = "";
    status = "";
    messagesModal?.open();
    const result = await rt.app.feedback.messages();
    if (result.ok) messages = result.value;
  }

  async function send(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const result = await rt.app.feedback.submit(kind, subject || kind, details);
    status = result.ok ? t("help.sent") : result.error.message;
    if (result.ok && kind === FeedbackKind.Message) {
      const refreshed = await rt.app.feedback.messages();
      if (refreshed.ok) messages = refreshed.value;
      details = "";
    }
  }

  async function vote(item: RoadmapItem): Promise<void> {
    const result = await rt.app.feedback.vote(item.id);
    if (result.ok) roadmap = roadmap.map((r) => (r.id === item.id ? result.value : r));
  }
</script>

<button
  type="button"
  popovertarget="help-menu"
  class="fixed right-5 bottom-5 z-30 grid size-11 place-items-center rounded-full border border-seam bg-raised text-lg text-ash shadow-lg hover:text-bone"
  style:anchor-name="--help"
  aria-label={t("help.open")}
  title={t("help.open")}
>
  ?
</button>

<div id="help-menu" popover class="help-menu m-0 w-60 rounded-md border border-seam bg-raised p-1 text-sm text-bone shadow-xl">
  <p class="px-2 pt-1 pb-1 font-display text-ash">{t("help.title")}</p>
  <ul>
    <li><button type="button" class="menu-item" onclick={() => openForm(FeedbackKind.Feature)}>{t("help.feature")}</button></li>
    <li><button type="button" class="menu-item" onclick={openRoadmap}>{t("help.roadmap")}</button></li>
    <li><button type="button" class="menu-item" onclick={() => openForm(FeedbackKind.Bug)}>{t("help.bug")}</button></li>
    <li><button type="button" class="menu-item" onclick={openMessages}>{t("help.messages")}</button></li>
    <li>
      <button type="button" class="menu-item" onclick={() => { hideMenu(); onshortcuts(); }}>
        {t("shortcuts.title")} <kbd class="ml-auto font-sans text-xs text-dim">?</kbd>
      </button>
    </li>
  </ul>
</div>

{#snippet signInHint()}
  <p class="text-sm text-ash">{t("help.needsAccount")} <a href="/account" class="text-plumb underline">{t("auth.signIn")}</a></p>
{/snippet}

<Modal bind:this={formModal} title={kind === FeedbackKind.Bug ? t("help.bug") : t("help.feature")}>
  {#if rt.user}
    <form onsubmit={send} class="flex flex-col gap-3">
      <label class="flex flex-col gap-1 text-sm">
        {t("help.subject")}
        <input bind:value={subject} required class="field" />
      </label>
      <label class="flex flex-col gap-1 text-sm">
        {t("help.details")}
        <textarea bind:value={details} rows="5" class="field"></textarea>
      </label>
      <p role="status" class="min-h-5 text-sm text-ash">{status}</p>
      <button class="self-end rounded-md bg-plumb px-4 py-2 text-sm font-medium text-ink">{t("help.send")}</button>
    </form>
  {:else}
    {@render signInHint()}
  {/if}
</Modal>

<Modal bind:this={roadmapModal} title={t("help.roadmap")} wide>
  <ul class="flex flex-col gap-2">
    {#each roadmap as item (item.id)}
      <li class="flex items-start justify-between gap-4 rounded-md bg-slate p-3">
        <div>
          <p class="font-medium">{item.title}</p>
          {#if item.body}<p class="mt-1 text-sm text-ash">{item.body}</p>{/if}
        </div>
        <button
          type="button"
          disabled={!rt.user}
          aria-pressed={item.voted}
          onclick={() => vote(item)}
          class="numerals shrink-0 rounded-md border border-seam px-3 py-1 text-sm aria-pressed:border-plumb aria-pressed:text-plumb disabled:opacity-50"
        >
          ▲ {item.votes}
          <span class="sr-only">{item.voted ? t("help.voted") : t("help.vote")}</span>
        </button>
      </li>
    {:else}
      <li class="text-sm text-dim">{t("review.nothing")}</li>
    {/each}
  </ul>
</Modal>

<Modal bind:this={messagesModal} title={t("help.messages")} wide>
  {#if rt.user}
    <ol class="flex max-h-80 flex-col gap-2 overflow-y-auto">
      {#each messages as message (message.id)}
        <li class={["max-w-[80%] rounded-md px-3 py-2 text-sm", message.fromAdmin ? "bg-slate" : "self-end bg-seam"]}>
          {message.body}
        </li>
      {:else}
        <li class="text-sm text-dim">{t("help.noMessages")}</li>
      {/each}
    </ol>
    <form onsubmit={send} class="flex gap-2">
      <input bind:value={details} required aria-label={t("help.details")} class="field flex-1" />
      <button class="rounded-md bg-plumb px-4 py-2 text-sm font-medium text-ink">{t("help.send")}</button>
    </form>
    <p role="status" class="text-sm text-ash">{status}</p>
  {:else}
    {@render signInHint()}
  {/if}
</Modal>

<style>
  .help-menu {
    position-anchor: --help;
    position-area: block-start span-inline-start;
    position-try-fallbacks: flip-block;
    margin-block-end: 8px;
    transform-origin: bottom right;
  }
</style>
