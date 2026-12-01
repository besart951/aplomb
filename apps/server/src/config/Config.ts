/** Server configuration from environment variables. */
export class Config {
  readonly port: number;
  readonly databaseUrl: string;
  readonly webDist: string | null;
  readonly adminEmail: string | null;
  readonly allowedOrigins: readonly string[];
  readonly sessionDays: number;
  readonly allowSignUp: boolean;

  private constructor(env: NodeJS.ProcessEnv) {
    this.port = Number(env["PORT"] ?? 8787);
    this.databaseUrl = env["DATABASE_URL"] ?? "postgres://aplomb:aplomb@localhost:5432/aplomb";
    this.webDist = env["WEB_DIST"] ?? null;
    this.adminEmail = env["ADMIN_EMAIL"]?.toLowerCase() ?? null;
    this.allowedOrigins = (
      env["ALLOWED_ORIGINS"] ?? "tauri://localhost,http://tauri.localhost,https://tauri.localhost"
    )
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);
    this.sessionDays = Number(env["SESSION_DAYS"] ?? 90);
    this.allowSignUp = (env["ALLOW_SIGNUP"] ?? "true") === "true";
  }

  static fromEnv(env: NodeJS.ProcessEnv = process.env): Config {
    return new Config(env);
  }

  static forTests(overrides: Record<string, string> = {}): Config {
    return new Config({ ADMIN_EMAIL: "admin@aplomb.test", ...overrides });
  }
}
