<script lang="ts">
  import { RuntimeContext } from "#lib/runtime/context.ts";
  import type { MessageKey } from "#lib/i18n/en.ts";
  import Modal from "./Modal.svelte";

  const rt = RuntimeContext.get();
  const t = (key: MessageKey) => rt.i18n.t(key);
  const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
  let modal = $state<Modal>();

  const rows: readonly { keys: readonly string[]; key: MessageKey }[] = [
    { keys: [mod, "K"], key: "shortcuts.palette" },
    { keys: [mod, "Z"], key: "shortcuts.undo" },
    { keys: ["?"], key: "shortcuts.help" },
    { keys: ["Space"], key: "shortcuts.timer" },
    { keys: ["Shift", "Enter"], key: "shortcuts.addTop" },
    { keys: ["Alt", "↑ ↓"], key: "shortcuts.move" },
    { keys: ["Alt", "← →"], key: "shortcuts.moveDay" },
    { keys: ["Esc"], key: "shortcuts.close" },
  ];

  export function open(): void {
    modal?.open();
  }
</script>

<Modal bind:this={modal} title={t("shortcuts.title")}>
  <dl class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-6 gap-y-3 text-sm">
    {#each rows as row (row.key)}
      <dt class="flex gap-1">
        {#each row.keys as k (k)}
          <kbd class="min-w-7 rounded-sm border border-seam bg-slate px-1.5 py-0.5 text-center font-sans text-xs shadow-[inset_0_-1px_0_var(--color-seam)]">{k}</kbd>
        {/each}
      </dt>
      <dd class="text-ash">{t(row.key)}</dd>
    {/each}
  </dl>
</Modal>
