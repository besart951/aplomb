import { serve } from "@hono/node-server";
import { Config } from "./config/Config.ts";
import { PostgresDatabase } from "./db/PostgresDatabase.ts";
import { Server } from "./Server.ts";

const config = Config.fromEnv();
const server = await Server.create(config, new PostgresDatabase(config.databaseUrl));
const http = serve({ fetch: (request) => server.fetch(request), port: config.port }, (info) => {
  console.log(`Aplomb API listening on :${info.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    http.close();
    void server.close().then(() => process.exit(0));
  });
}
