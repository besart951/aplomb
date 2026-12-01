import { serveStatic } from "@hono/node-server/serve-static";
import type { Hono } from "hono";
import type { AppEnv } from "./AppEnv.ts";

/** Serves the built web app with an SPA fallback to index.html. */
export class StaticSite {
  readonly #root: string;

  constructor(root: string) {
    this.#root = root;
  }

  register(app: Hono<AppEnv>): void {
    app.use("/_app/immutable/*", async (c, next) => {
      await next();
      c.header("Cache-Control", "public, max-age=31536000, immutable");
    });
    app.use("/service-worker.js", async (c, next) => {
      await next();
      c.header("Cache-Control", "no-cache");
    });
    app.get("*", serveStatic({ root: this.#root }));
    app.get(
      "*",
      async (c, next) => {
        c.header("Cache-Control", "no-cache");
        await next();
      },
      serveStatic({ root: this.#root, path: "index.html" }),
    );
  }
}
