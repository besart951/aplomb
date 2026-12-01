import type { Hono, MiddlewareHandler } from "hono";
import type { AppEnv } from "./AppEnv.ts";

/** A group of routes registered on the app. */
export interface Controller {
  register(app: Hono<AppEnv>, requireUser: MiddlewareHandler<AppEnv>): void;
}
