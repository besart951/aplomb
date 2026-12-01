import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/** scrypt password hashes in the form `scrypt$N$r$p$salt$hash` (base64url). */
export class PasswordHasher {
  static readonly N = 16_384;
  static readonly R = 8;
  static readonly P = 1;
  static readonly KEY_LENGTH = 64;
  static readonly MIN_LENGTH = 10;

  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await PasswordHasher.#derive(
      password,
      salt,
      PasswordHasher.N,
      PasswordHasher.R,
      PasswordHasher.P,
    );
    return [
      "scrypt",
      PasswordHasher.N,
      PasswordHasher.R,
      PasswordHasher.P,
      salt.toString("base64url"),
      key.toString("base64url"),
    ].join("$");
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const [scheme, n, r, p, salt, hash] = stored.split("$");
    if (scheme !== "scrypt" || !salt || !hash) return false;
    const expected = Buffer.from(hash, "base64url");
    const actual = await PasswordHasher.#derive(
      password,
      Buffer.from(salt, "base64url"),
      Number(n),
      Number(r),
      Number(p),
    );
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  static #derive(password: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(
        password.normalize("NFKC"),
        salt,
        PasswordHasher.KEY_LENGTH,
        { N: n, r, p, maxmem: 64 * 1024 * 1024 },
        (err, key) => (err ? reject(err) : resolve(key)),
      );
    });
  }
}
