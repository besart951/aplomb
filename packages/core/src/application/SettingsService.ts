import { Settings, type SettingsSnapshot } from "../domain/Settings.ts";
import type { AppContext } from "./Context.ts";

export class SettingsService {
  readonly #ctx: AppContext;

  constructor(ctx: AppContext) {
    this.#ctx = ctx;
  }

  current(): Settings {
    return Settings.fromSnapshot(this.#ctx.store.get("settings", Settings.ID));
  }

  update(changes: Partial<Omit<SettingsSnapshot, "id">>): Settings {
    const next = this.current().with(changes);
    this.#ctx.store.put("settings", next.toSnapshot());
    return next;
  }
}
