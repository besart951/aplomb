/**
 * NFR-03 for the desktop app: checks GitHub releases for a signed update,
 * downloads it in the background and offers a restart. Timers survive a
 * restart because they are stored as timestamps; notes are saved on blur.
 */
export class DesktopUpdater {
  static readonly CHECK_INTERVAL_MS = 6 * 60 * 60_000;

  ready = $state<string | null>(null);

  static isDesktop(): boolean {
    return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
  }

  start(): void {
    if (!DesktopUpdater.isDesktop()) return;
    void this.#check();
    setInterval(() => void this.#check(), DesktopUpdater.CHECK_INTERVAL_MS);
  }

  async restart(): Promise<void> {
    const { relaunch } = await import("@tauri-apps/plugin-process");
    await relaunch();
  }

  async #check(): Promise<void> {
    if (this.ready) return;
    try {
      const { check } = await import("@tauri-apps/plugin-updater");
      const update = await check();
      if (!update) return;
      await update.downloadAndInstall();
      this.ready = update.version;
    } catch (error) {
      console.warn("Update check failed", error);
    }
  }
}
