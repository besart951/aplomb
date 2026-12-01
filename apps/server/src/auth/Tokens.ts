import { createHash, randomBytes } from "node:crypto";

/** Opaque bearer tokens; only their SHA-256 is stored. */
export class Tokens {
  issue(): string {
    return randomBytes(32).toString("base64url");
  }

  hash(token: string): string {
    return createHash("sha256").update(token).digest("base64url");
  }
}
