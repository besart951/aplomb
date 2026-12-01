import { getContext, setContext } from "svelte";
import type { AppRuntime } from "./AppRuntime.svelte.ts";

const KEY = Symbol("aplomb.runtime");

/** Svelte context access to the single {@link AppRuntime}. */
export class RuntimeContext {
  static provide(runtime: AppRuntime): void {
    setContext(KEY, runtime);
  }

  static get(): AppRuntime {
    return getContext<AppRuntime>(KEY);
  }
}
