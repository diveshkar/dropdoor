import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// scrypt: built into Node, memory-hard, no extra dependency.
const N = 2 ** 15;
const R = 8;
const P = 1;
const KEY_LEN = 64;
const MAX_MEM = 128 * 1024 * 1024;

function derive(password: string, salt: Buffer, n = N, r = R, p = P): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, KEY_LEN, { N: n, r, p, maxmem: MAX_MEM }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

/** Format: scrypt$N$r$p$salt$hash (salt and hash are base64). */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const parts = (stored ?? "").split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    // Unknown account or no password set: do the same work anyway so timing doesn't reveal which.
    await derive(password, Buffer.alloc(16));
    return false;
  }
  const [, n, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await derive(password, Buffer.from(saltB64, "base64"), Number(n), Number(r), Number(p));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const OBVIOUS = ["password", "admin", "dropdoner", "qwerty", "123456", "letmein", "trinco"];

/** Returns a message to show the person, or null if the password is acceptable. */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < 8) return "Use at least 8 characters.";
  const lower = password.toLowerCase();
  const local = email.split("@")[0]?.toLowerCase() ?? "";
  if (local.length >= 3 && lower.includes(local)) return "Don't use any part of your email address.";
  const hit = OBVIOUS.find((w) => lower.includes(w));
  if (hit) return `Don't use common words like "${hit}". A few unrelated words work well.`;
  if (new Set(password).size < 6) return "Use a wider mix of characters.";
  return null;
}
