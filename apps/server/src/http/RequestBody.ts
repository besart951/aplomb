import type { Context } from "hono";

/** Defensive reading of untrusted JSON bodies. */
export class RequestBody {
  static async object(c: Context): Promise<Record<string, unknown>> {
    const body: unknown = await c.req.json().catch(() => null);
    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  }

  static async raw(c: Context): Promise<unknown> {
    return c.req.json().catch(() => null);
  }

  static string(body: Record<string, unknown>, key: string): string {
    const value = body[key];
    return typeof value === "string" ? value : "";
  }

  /** Behind the reverse proxy the client address arrives in X-Forwarded-For. */
  static clientIp(c: Context): string {
    return (
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || c.req.header("x-real-ip") || "local"
    );
  }
}
