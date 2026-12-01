import { serve } from "@hono/node-server";
import { Config } from "../src/config/Config.ts";
import { Server } from "../src/Server.ts";
import { PgliteDatabase } from "./PgliteDatabase.ts";

/** Local end-to-end server on an in-process database (no Postgres needed). */
const config = Config.fromEnv();
const server = await Server.create(config, new PgliteDatabase());
serve({ fetch: (r) => server.fetch(r), port: config.port }, (info) =>
  console.log(`dev server on :${info.port}`),
);
