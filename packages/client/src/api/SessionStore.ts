import type { TokenSource } from "./ApiClient.ts";
import type { AuthSession, User } from "./AuthApi.ts";

/** Key-value storage port (localStorage in browsers). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Remembers the signed-in session between app starts. */
export class SessionStore implements TokenSource {
  static readonly KEY = "aplomb.session";

  readonly #storage: KeyValueStorage;
  #session: AuthSession | null;

  constructor(storage: KeyValueStorage) {
    this.#storage = storage;
    this.#session = SessionStore.#read(storage);
  }

  token(): string | null {
    return this.#session?.token ?? null;
  }

  user(): User | null {
    return this.#session?.user ?? null;
  }

  save(session: AuthSession): void {
    this.#session = session;
    this.#storage.setItem(SessionStore.KEY, JSON.stringify(session));
  }

  clear(): void {
    this.#session = null;
    this.#storage.removeItem(SessionStore.KEY);
  }

  static #read(storage: KeyValueStorage): AuthSession | null {
    try {
      const raw = storage.getItem(SessionStore.KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  }
}

export class MemoryStorage implements KeyValueStorage {
  readonly #map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.#map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.#map.set(key, value);
  }
  removeItem(key: string): void {
    this.#map.delete(key);
  }
}
