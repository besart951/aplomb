import { Workspace, type Calendar, type Clock, type IdGenerator } from "@aplomb/core";
import { ApiClient } from "./api/ApiClient.ts";
import { AuthApi } from "./api/AuthApi.ts";
import { FeedbackApi } from "./api/FeedbackApi.ts";
import { SessionStore, type KeyValueStorage } from "./api/SessionStore.ts";
import { AuthService } from "./AuthService.ts";
import type { RecordPersistence } from "./persistence/RecordPersistence.ts";
import { StorePersister } from "./persistence/StorePersister.ts";
import { SyncEngine, type Scheduler } from "./sync/SyncEngine.ts";
import { HttpSyncTransport } from "./sync/SyncTransport.ts";

export interface ClientConfig {
  readonly apiBaseUrl: string;
  readonly storage: KeyValueStorage;
  readonly persistence: RecordPersistence;
  readonly scheduler: Scheduler;
  readonly clock: Clock;
  readonly calendar: Calendar;
  readonly ids: IdGenerator;
  readonly fetch?: typeof fetch;
}

/** Composition root of a client (web, PWA, desktop). */
export class ClientApp {
  static readonly DEVICE_KEY = "deviceId";

  readonly workspace: Workspace;
  readonly persister: StorePersister;
  readonly sync: SyncEngine;
  readonly auth: AuthService;
  readonly feedback: FeedbackApi;

  private constructor(config: ClientConfig, deviceId: string) {
    const session = new SessionStore(config.storage);
    const api = new ApiClient(config.apiBaseUrl, session, config.fetch);
    this.workspace = new Workspace({
      clock: config.clock,
      calendar: config.calendar,
      ids: config.ids,
      deviceId,
    });
    this.persister = new StorePersister(this.workspace.store, config.persistence);
    this.sync = new SyncEngine(
      this.workspace.store,
      config.persistence,
      this.persister,
      new HttpSyncTransport(api),
      config.scheduler,
    );
    this.auth = new AuthService(new AuthApi(api), session, config.persistence, this.sync);
    this.feedback = new FeedbackApi(api);
    this.sync.remoteApplied.subscribe(() => this.workspace.tracking.tracker.reconcile());
  }

  static async boot(config: ClientConfig): Promise<ClientApp> {
    const deviceId = await ClientApp.#deviceId(config);
    const app = new ClientApp(config, deviceId);
    await app.persister.start();
    app.workspace.startDay();
    app.auth.resume();
    return app;
  }

  static async #deviceId(config: ClientConfig): Promise<string> {
    const existing = await config.persistence.getMeta(ClientApp.DEVICE_KEY);
    if (existing) return existing;
    const created = config.ids.next();
    await config.persistence.setMeta(ClientApp.DEVICE_KEY, created);
    return created;
  }
}
