import type { Hono, MiddlewareHandler } from "hono";
import { SyncPayload } from "@aplomb/core";
import type { SyncService } from "../sync/SyncService.ts";
import type { AppEnv } from "./AppEnv.ts";
import type { Controller } from "./Controller.ts";
import { RequestBody } from "./RequestBody.ts";

export class SyncController implements Controller {
  readonly #sync: SyncService;

  constructor(sync: SyncService) {
    this.#sync = sync;
  }

  register(app: Hono<AppEnv>, requireUser: MiddlewareHandler<AppEnv>): void {
    app.post("/api/sync", requireUser, async (c) => {
      const request = SyncPayload.parseRequest(await RequestBody.raw(c));
      if (!request) return c.json({ error: "Invalid sync payload" }, 400);
      return c.json(await this.#sync.exchange(c.get("user").id, request));
    });
  }
}
