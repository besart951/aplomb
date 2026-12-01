import type { Result, SyncRequest, SyncResponse } from "@aplomb/core";
import type { ApiClient, ApiError } from "../api/ApiClient.ts";

/** Port to the server's sync endpoint. */
export interface SyncTransport {
  exchange(request: SyncRequest): Promise<Result<SyncResponse, ApiError>>;
}

export class HttpSyncTransport implements SyncTransport {
  readonly #api: ApiClient;

  constructor(api: ApiClient) {
    this.#api = api;
  }

  exchange(request: SyncRequest): Promise<Result<SyncResponse, ApiError>> {
    return this.#api.post<SyncResponse>("/api/sync", request);
  }
}
