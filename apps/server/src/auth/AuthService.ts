import { randomUUID } from "node:crypto";
import { Results, type Result } from "@aplomb/core";
import type { Config } from "../config/Config.ts";
import type { Database } from "../db/Database.ts";
import type { PasswordHasher } from "./PasswordHasher.ts";
import { SessionRepository } from "./SessionRepository.ts";
import type { Tokens } from "./Tokens.ts";
import { UserRepository, type PublicUser, type UserRow } from "./UserRepository.ts";

export const AuthErrorKind = {
  InvalidInput: "invalidInput",
  EmailTaken: "emailTaken",
  WrongCredentials: "wrongCredentials",
  SignUpClosed: "signUpClosed",
} as const;
export type AuthErrorKind = (typeof AuthErrorKind)[keyof typeof AuthErrorKind];

export interface AuthenticatedUser extends PublicUser {
  readonly isAdmin: boolean;
}

export interface IssuedSession {
  readonly token: string;
  readonly user: PublicUser;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Accounts and bearer sessions (FR-02). */
export class AuthService {
  static readonly DUMMY_HASH = "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAA";

  readonly #db: Database;
  readonly #users: UserRepository;
  readonly #sessions: SessionRepository;
  readonly #hasher: PasswordHasher;
  readonly #tokens: Tokens;
  readonly #config: Config;

  constructor(db: Database, hasher: PasswordHasher, tokens: Tokens, config: Config) {
    this.#db = db;
    this.#users = new UserRepository(db);
    this.#sessions = new SessionRepository(db);
    this.#hasher = hasher;
    this.#tokens = tokens;
    this.#config = config;
  }

  async signUp(input: {
    email: string;
    password: string;
    name: string;
  }): Promise<Result<IssuedSession, AuthErrorKind>> {
    if (!this.#config.allowSignUp) return Results.err(AuthErrorKind.SignUpClosed);
    const email = input.email.trim().toLowerCase();
    if (!EMAIL.test(email) || input.password.length < 10 || input.password.length > 512) {
      return Results.err(AuthErrorKind.InvalidInput);
    }
    const id = randomUUID();
    const created = await this.#users.insert({
      id,
      email,
      name: input.name.trim().slice(0, 120),
      passwordHash: await this.#hasher.hash(input.password),
      isAdmin: email === this.#config.adminEmail,
    });
    if (!created) return Results.err(AuthErrorKind.EmailTaken);
    return Results.ok(await this.#issue({ id, email, name: input.name.trim() }));
  }

  async logIn(input: {
    email: string;
    password: string;
  }): Promise<Result<IssuedSession, AuthErrorKind>> {
    const user = await this.#users.byEmail(input.email.trim().toLowerCase());
    // verify against a dummy hash for unknown users so timing does not reveal accounts
    const ok = await this.#hasher.verify(
      input.password,
      user?.password_hash ?? AuthService.DUMMY_HASH,
    );
    if (!user || !ok) return Results.err(AuthErrorKind.WrongCredentials);
    return Results.ok(await this.#issue(UserRepository.toPublic(user)));
  }

  async authenticate(token: string): Promise<AuthenticatedUser | undefined> {
    const userId = await this.#sessions.userIdFor(this.#tokens.hash(token));
    if (!userId) return undefined;
    const row = await this.#users.byId(userId);
    return row ? AuthService.#toAuthenticated(row) : undefined;
  }

  async logOut(token: string): Promise<void> {
    await this.#sessions.remove(this.#tokens.hash(token));
  }

  /** Deletes the account and, by cascade, all of its data. */
  async deleteAccount(userId: string): Promise<void> {
    await this.#db.transaction((tx) => new UserRepository(tx).remove(userId));
  }

  async #issue(user: PublicUser): Promise<IssuedSession> {
    const token = this.#tokens.issue();
    const expires = new Date(Date.now() + this.#config.sessionDays * 86_400_000);
    await this.#sessions.create(this.#tokens.hash(token), user.id, expires);
    return { token, user };
  }

  static #toAuthenticated(row: UserRow): AuthenticatedUser {
    return { ...UserRepository.toPublic(row), isAdmin: row.is_admin };
  }
}
