import { Results, type Result } from "@aplomb/core";

export const ApiErrorKind = {
  Offline: "offline",
  Unauthorized: "unauthorized",
  Invalid: "invalid",
  Conflict: "conflict",
  Server: "server",
} as const;
export type ApiErrorKind = (typeof ApiErrorKind)[keyof typeof ApiErrorKind];

export interface ApiError {
  readonly kind: ApiErrorKind;
  readonly status: number;
  readonly message: string;
}

/** Supplies the bearer token of the signed-in user. */
export interface TokenSource {
  token(): string | null;
}

/** Thin fetch wrapper that turns transport failures into {@link Result} values. */
export class ApiClient {
  readonly #baseUrl: string;
  readonly #tokens: TokenSource;
  readonly #fetch: typeof fetch;

  constructor(
    baseUrl: string,
    tokens: TokenSource,
    fetchImpl: typeof fetch = globalThis.fetch.bind(globalThis),
  ) {
    this.#baseUrl = baseUrl.replace(/\/$/, "");
    this.#tokens = tokens;
    this.#fetch = fetchImpl;
  }

  get<T>(path: string): Promise<Result<T, ApiError>> {
    return this.#request<T>("GET", path, undefined);
  }

  post<T>(path: string, body: unknown): Promise<Result<T, ApiError>> {
    return this.#request<T>("POST", path, body);
  }

  delete<T>(path: string): Promise<Result<T, ApiError>> {
    return this.#request<T>("DELETE", path, undefined);
  }

  async #request<T>(method: string, path: string, body: unknown): Promise<Result<T, ApiError>> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const token = this.#tokens.token();
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    let response: Response;
    try {
      response = await this.#fetch(`${this.#baseUrl}${path}`, {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      return Results.err({ kind: ApiErrorKind.Offline, status: 0, message: "Network unreachable" });
    }
    const payload = await response.json().catch(() => null);
    if (response.ok) return Results.ok(payload as T);
    const message = ApiClient.#message(payload) ?? response.statusText;
    return Results.err({
      kind: ApiClient.#kind(response.status),
      status: response.status,
      message,
    });
  }

  static #kind(status: number): ApiErrorKind {
    if (status === 401 || status === 403) return ApiErrorKind.Unauthorized;
    if (status === 409) return ApiErrorKind.Conflict;
    if (status >= 400 && status < 500) return ApiErrorKind.Invalid;
    return ApiErrorKind.Server;
  }

  static #message(payload: unknown): string | null {
    if (typeof payload === "object" && payload !== null && "error" in payload) {
      const error = (payload as { error: unknown }).error;
      return typeof error === "string" ? error : null;
    }
    return null;
  }
}
