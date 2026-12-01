import type { Result } from "@aplomb/core";
import type { ApiClient, ApiError } from "./ApiClient.ts";

export interface User {
  readonly id: string;
  readonly email: string;
  readonly name: string;
}

export interface AuthSession {
  readonly token: string;
  readonly user: User;
}

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

export class AuthApi {
  readonly #api: ApiClient;

  constructor(api: ApiClient) {
    this.#api = api;
  }

  signUp(
    credentials: Credentials & { readonly name: string },
  ): Promise<Result<AuthSession, ApiError>> {
    return this.#api.post("/api/auth/signup", credentials);
  }

  logIn(credentials: Credentials): Promise<Result<AuthSession, ApiError>> {
    return this.#api.post("/api/auth/login", credentials);
  }

  logOut(): Promise<Result<{ ok: true }, ApiError>> {
    return this.#api.post("/api/auth/logout", {});
  }

  me(): Promise<Result<User, ApiError>> {
    return this.#api.get("/api/auth/me");
  }

  deleteAccount(): Promise<Result<{ ok: true }, ApiError>> {
    return this.#api.delete("/api/auth/account");
  }
}
