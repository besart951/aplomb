import {
  BrowserScheduler,
  ClientApp,
  IndexedDbPersistence,
  MemoryPersistence,
  SyncStatus,
  type User,
} from "@aplomb/client";
import {
  SystemCalendar,
  SystemClock,
  UuidGenerator,
  type LocalDate,
  type Workspace,
} from "@aplomb/core";
import { I18n } from "../i18n/I18n.svelte.ts";
import { ApiBaseUrl } from "./ApiBaseUrl.ts";
import { DesktopUpdater } from "./DesktopUpdater.svelte.ts";

/**
 * Reactive bridge between the framework-free domain and Svelte. Every store
 * change bumps {@link revision}; views read it to re-derive their data.
 */
export class AppRuntime {
  static readonly TICK_MS = 1_000;
  static readonly SYNC_INTERVAL_MS = 60_000;

  readonly i18n = new I18n();
  readonly updater = new DesktopUpdater();
  readonly server: ApiBaseUrl;
  readonly app: ClientApp;
  revision = $state(0);
  now = $state(Date.now());
  syncStatus = $state<SyncStatus>(SyncStatus.SignedOut);
  user = $state<User | null>(null);
  announcement = $state("");
  lastActivity = Date.now();
  #today: string;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;

  private constructor(app: ClientApp, server: ApiBaseUrl) {
    this.app = app;
    this.server = server;
    this.user = app.auth.user();
    this.syncStatus = app.sync.current;
    this.i18n.locale = app.workspace.settings.current().locale;
    this.#today = this.today.toString();
    app.workspace.store.changes.subscribe(() => {
      this.revision += 1;
      this.i18n.locale = app.workspace.settings.current().locale;
    });
    app.sync.status.subscribe((status) => (this.syncStatus = status));
    app.auth.changed.subscribe((user) => (this.user = user));
  }

  static async boot(): Promise<AppRuntime> {
    const server = new ApiBaseUrl(localStorage, import.meta.env["VITE_API_URL"] ?? location.origin);
    const app = await ClientApp.boot({
      apiBaseUrl: server.value,
      storage: localStorage,
      persistence: IndexedDbPersistence.isAvailable()
        ? new IndexedDbPersistence("aplomb")
        : new MemoryPersistence(),
      scheduler: new BrowserScheduler(),
      clock: new SystemClock(),
      calendar: new SystemCalendar(),
      ids: new UuidGenerator(),
    });
    const runtime = new AppRuntime(app, server);
    runtime.#startTimers();
    runtime.updater.start();
    AppRuntime.#installOffline();
    return runtime;
  }

  get ws(): Workspace {
    return this.app.workspace;
  }

  get today(): LocalDate {
    return this.ws.context.calendar.dateOf(this.now);
  }

  /** Computes from the domain and re-runs whenever data changes. */
  read<T>(compute: () => T): T {
    void this.revision;
    return compute();
  }

  /** Like {@link read}, but also re-runs every second (running timers, "now" lines). */
  live<T>(compute: () => T): T {
    void this.revision;
    void this.now;
    return compute();
  }

  /** Polite screen-reader message (delayed so focus changes do not swallow it). */
  announce(message: string): void {
    this.announcement = "";
    clearTimeout(this.#announceTimer);
    this.#announceTimer = setTimeout(() => (this.announcement = message), 500);
  }

  markActivity(): void {
    this.lastActivity = Date.now();
  }

  /** Service worker for the offline shell and persistent storage for IndexedDB (NFR-01, NFR-03). */
  static #installOffline(): void {
    if (
      "serviceWorker" in navigator &&
      window.isSecureContext &&
      location.protocol.startsWith("http")
    ) {
      void navigator.serviceWorker.register("/service-worker.js");
    }
    void navigator.storage?.persist?.();
  }

  #startTimers(): void {
    setInterval(() => {
      this.now = Date.now();
      const today = this.today.toString();
      if (today !== this.#today) {
        this.#today = today;
        this.ws.startDay();
      }
    }, AppRuntime.TICK_MS);
    setInterval(() => this.app.sync.requestSync(0), AppRuntime.SYNC_INTERVAL_MS);
    addEventListener("online", () => this.app.sync.requestSync(0));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") this.app.sync.requestSync(0);
    });
    for (const type of ["pointerdown", "keydown"])
      addEventListener(type, () => this.markActivity(), { passive: true });
  }
}
