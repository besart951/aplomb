import type { AuthenticatedUser } from "../auth/AuthService.ts";

/** Hono context variables set by the authentication middleware. */
export interface AppEnv {
  Variables: {
    user: AuthenticatedUser;
    token: string;
  };
}
