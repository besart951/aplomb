import type { Context, Hono, MiddlewareHandler } from "hono";
import { ExhaustiveCheck } from "@aplomb/core";
import { AuthErrorKind, type AuthService } from "../auth/AuthService.ts";
import type { LoginThrottle } from "../auth/LoginThrottle.ts";
import type { AppEnv } from "./AppEnv.ts";
import type { Controller } from "./Controller.ts";
import { RequestBody } from "./RequestBody.ts";

export class AuthController implements Controller {
  readonly #auth: AuthService;
  readonly #throttle: LoginThrottle;

  constructor(auth: AuthService, throttle: LoginThrottle) {
    this.#auth = auth;
    this.#throttle = throttle;
  }

  register(app: Hono<AppEnv>, requireUser: MiddlewareHandler<AppEnv>): void {
    app.post("/api/auth/signup", async (c) => {
      if (!this.#throttle.allow(`signup:${RequestBody.clientIp(c)}`))
        return c.json({ error: "Too many attempts" }, 429);
      const body = await RequestBody.object(c);
      const result = await this.#auth.signUp({
        email: RequestBody.string(body, "email"),
        password: RequestBody.string(body, "password"),
        name: RequestBody.string(body, "name"),
      });
      return result.ok ? c.json(result.value, 201) : AuthController.#error(c, result.error);
    });

    app.post("/api/auth/login", async (c) => {
      const body = await RequestBody.object(c);
      const email = RequestBody.string(body, "email").toLowerCase();
      const key = `login:${RequestBody.clientIp(c)}:${email}`;
      if (!this.#throttle.allow(key))
        return c.json({ error: "Too many attempts, try again later" }, 429);
      const result = await this.#auth.logIn({
        email,
        password: RequestBody.string(body, "password"),
      });
      if (!result.ok) return AuthController.#error(c, result.error);
      this.#throttle.reset(key);
      return c.json(result.value);
    });

    app.post("/api/auth/logout", requireUser, async (c) => {
      await this.#auth.logOut(c.get("token"));
      return c.json({ ok: true });
    });

    app.get("/api/auth/me", requireUser, (c) => {
      const { id, email, name } = c.get("user");
      return c.json({ id, email, name });
    });

    app.delete("/api/auth/account", requireUser, async (c) => {
      await this.#auth.deleteAccount(c.get("user").id);
      return c.json({ ok: true });
    });
  }

  static #error(c: Context<AppEnv>, kind: AuthErrorKind): Response {
    switch (kind) {
      case AuthErrorKind.InvalidInput:
        return c.json(
          { error: "Enter a valid email and a password with at least 10 characters" },
          400,
        );
      case AuthErrorKind.EmailTaken:
        return c.json({ error: "This email already has an account" }, 409);
      case AuthErrorKind.WrongCredentials:
        return c.json({ error: "Email or password is wrong" }, 401);
      case AuthErrorKind.SignUpClosed:
        return c.json({ error: "Sign-up is closed on this server" }, 403);
      default:
        return ExhaustiveCheck.never(kind);
    }
  }
}
