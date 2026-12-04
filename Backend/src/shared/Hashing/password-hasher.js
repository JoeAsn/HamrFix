import argon2 from "argon2";

// Explicit Argon2id parameters make the password hashing policy visible and
// configurable in one place. The library generates a unique salt per hash.
export const ARGON_OPTIONS = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB
  timeCost: 2,
  parallelism: 1,
});

/** Hash a password with Argon2id for safe storage. */
export async function hashPassword(password) {
  return argon2.hash(password, ARGON_OPTIONS);
}

/** Compare a plain-text password with an Argon2 hash. */
export async function verifyPassword(hash, password) {
  return argon2.verify(hash, password);
}
