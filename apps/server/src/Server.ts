import { PasswordHasher } from "./auth/PasswordHasher.ts";
import { AuthService } from "./auth/AuthService.ts";
import { LoginThrottle } from "./auth/LoginThrottle.ts";
import { Tokens } from "./auth/Tokens.ts";
import type { Config } from "./config/Config.ts";
import type { Database } from "./db/Database.ts";
import { Migrations } from "./db/Migrations.ts";
import { FeedbackService } from "./feedback/FeedbackService.ts";
import { AuthController } from "./http/AuthController.ts";
import { FeedbackController } from "./http/FeedbackController.ts";
import { HttpApp } from "./http/HttpApp.ts";
import { StaticSite } from "./http/StaticSite.ts";
import { SyncController } from "./http/SyncController.ts";
import { SyncService } from "./sync/SyncService.ts";

/** Composition root of the API. */
export class Server {
  readonly http: HttpApp;
  readonly auth: AuthService;
  readonly #db: Database;

  private constructor(config: Config, db: Database) {
    this.#db = db;
    this.auth = new AuthService(db, new PasswordHasher(), new Tokens(), config);
    this.http = new HttpApp(config, this.auth, [
      new AuthController(this.auth, new LoginThrottle()),
      new SyncController(new SyncService(db)),
      new FeedbackController(new FeedbackService(db)),
    ]);
    if (config.webDist) new StaticSite(config.webDist).register(this.http.app);
  }

  static async create(config: Config, db: Database): Promise<Server> {
    await Migrations.apply(db);
    return new Server(config, db);
  }

  fetch(request: Request): Response | Promise<Response> {
    return this.http.app.fetch(request);
  }

  close(): Promise<void> {
    return this.#db.close();
  }
}
