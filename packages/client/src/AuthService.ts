import { Emitter, Results, type Result } from "@aplomb/core";
import type { ApiError } from "./api/ApiClient.ts";
import type { AuthApi, AuthSession, Credentials, User } from "./api/AuthApi.ts";
import type { SessionStore } from "./api/SessionStore.ts";
import type { RecordPersistence } from "./persistence/RecordPersistence.ts";
import type { SyncEngine } from "./sync/SyncEngine.ts";

export interface SignInOutcome {
  readonly user: User;
  /** Local data belonged to another account and was wiped: the app must reload. */
  readonly reload: boolean;
}

/** Sign-up, sign-in and sign-out; binds the local database to one account. */
export class AuthService {
  static readonly ACCOUNT_KEY = "accountId";

  readonly changed = new Emitter<User | null>();
  readonly #api: AuthApi;
  readonly #session: SessionStore;
  readonly #persistence: RecordPersistence;
  readonly #sync: SyncEngine;

  constructor(
    api: AuthApi,
    session: SessionStore,
    persistence: RecordPersistence,
    sync: SyncEngine,
  ) {
    this.#api = api;
    this.#session = session;
    this.#persistence = persistence;
    this.#sync = sync;
  }

  user(): User | null {
    return this.#session.user();
  }

  /** Re-enables sync for a remembered session. */
  resume(): void {
    if (this.#session.token()) this.#sync.enable();
    else this.#sync.disable();
  }

  async signIn(credentials: Credentials): Promise<Result<SignInOutcome, ApiError>> {
    return this.#establish(await this.#api.logIn(credentials));
  }

  async signUp(
    credentials: Credentials & { readonly name: string },
  ): Promise<Result<SignInOutcome, ApiError>> {
    return this.#establish(await this.#api.signUp(credentials));
  }

  /** Signs out and removes local data from this device. */
  async signOut(): Promise<void> {
    await this.#sync.syncNow();
    await this.#api.logOut();
    this.#sync.disable();
    this.#session.clear();
    await this.#persistence.clear();
    this.changed.emit(null);
  }

  async #establish(
    result: Result<AuthSession, ApiError>,
  ): Promise<Result<SignInOutcome, ApiError>> {
    if (!result.ok) return result;
    const { user } = result.value;
    const bound = await this.#persistence.getMeta(AuthService.ACCOUNT_KEY);
    const reload = bound !== null && bound !== user.id;
    if (reload) await this.#persistence.clear();
    await this.#persistence.setMeta(AuthService.ACCOUNT_KEY, user.id);
    this.#session.save(result.value);
    if (!reload) this.#sync.enable();
    this.changed.emit(user);
    return Results.ok({ user, reload });
  }
}
