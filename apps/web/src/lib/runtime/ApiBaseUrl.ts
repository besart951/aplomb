import type { KeyValueStorage } from "@aplomb/client";

/**
 * Where the API lives. The web build is served by the API itself (same origin);
 * the desktop app uses the build-time default or a user override.
 */
export class ApiBaseUrl {
  static readonly KEY = "aplomb.server";

  readonly #storage: KeyValueStorage;
  readonly #fallback: string;

  constructor(storage: KeyValueStorage, fallback: string) {
    this.#storage = storage;
    this.#fallback = fallback;
  }

  get value(): string {
    return this.#storage.getItem(ApiBaseUrl.KEY) ?? this.#fallback;
  }

  set(url: string): void {
    const trimmed = url.trim().replace(/\/$/, "");
    if (trimmed.length === 0) this.#storage.removeItem(ApiBaseUrl.KEY);
    else this.#storage.setItem(ApiBaseUrl.KEY, trimmed);
  }
}
