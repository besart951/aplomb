<script lang="ts">
  import { RuntimeContext } from "#lib/runtime/context.ts";
  const rt = RuntimeContext.get();
</script>

<p role="status" class="sr-only">{rt.announcement}</p>
