import { Hono, type MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import type { AuthService } from "../auth/AuthService.ts";
import type { Config } from "../config/Config.ts";
import type { AppEnv } from "./AppEnv.ts";
import type { Controller } from "./Controller.ts";

/** Builds the Hono application from controllers (composition, no inheritance). */
export class HttpApp {
  static readonly MAX_BODY = 10 * 1024 * 1024;

  readonly app = new Hono<AppEnv>();

  constructor(config: Config, auth: AuthService, controllers: readonly Controller[]) {
    this.app.use("*", secureHeaders({ crossOriginEmbedderPolicy: false }));
    this.app.use(
      "/api/*",
      cors({
        origin: [...config.allowedOrigins],
        allowHeaders: ["Authorization", "Content-Type"],
        maxAge: 600,
      }),
    );
    this.app.use(
      "/api/*",
      bodyLimit({
        maxSize: HttpApp.MAX_BODY,
        onError: (c) => c.json({ error: "Payload too large" }, 413),
      }),
    );
    this.app.get("/api/health", (c) => c.json({ ok: true }));
    const requireUser = HttpApp.#requireUser(auth);
    for (const controller of controllers) controller.register(this.app, requireUser);
    this.app.all("/api/*", (c) => c.json({ error: "Not found" }, 404));
    this.app.onError((error, c) => {
      console.error(error);
      return c.json({ error: "Internal error" }, 500);
    });
  }

  static #requireUser(auth: AuthService): MiddlewareHandler<AppEnv> {
    return async (c, next) => {
      const header = c.req.header("authorization") ?? "";
      const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
      const user = token ? await auth.authenticate(token) : undefined;
      if (!user) return c.json({ error: "Sign in required" }, 401);
      c.set("user", user);
      c.set("token", token);
      await next();
    };
  }
}
