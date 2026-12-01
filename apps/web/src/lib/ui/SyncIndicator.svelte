<script lang="ts">
  import { ExhaustiveCheck } from "@aplomb/core";
  import { SyncStatus } from "@aplomb/client";
  import { RuntimeContext } from "#lib/runtime/context.ts";

  const rt = RuntimeContext.get();

  const tone = $derived.by(() => {
    switch (rt.syncStatus) {
      case SyncStatus.Idle:
        return "bg-[#7bc4a4]";
      case SyncStatus.Syncing:
        return "bg-plumb";
      case SyncStatus.Offline:
      case SyncStatus.SignedOut:
        return "bg-dim";
      case SyncStatus.Error:
        return "bg-alert";
      default:
        return ExhaustiveCheck.never(rt.syncStatus);
    }
  });
  const label = $derived(rt.i18n.t(`sync.${rt.syncStatus}`));
</script>

<a href="/account" class="flex items-center gap-2 rounded-sm px-2 py-1 text-sm text-ash hover:text-bone" title={label}>
  <span class={["size-2 rounded-full", tone]} aria-hidden="true"></span>
  <span class="sr-only">{label}</span>
</a>
