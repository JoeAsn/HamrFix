import { createHash, randomBytes } from "node:crypto";
import {
  createAuthSession,
  deleteAuthSession,
  isRegistered,
  loginRepo,
  registerRepo,
} from "./auth.repository.js";
import { hashPassword } from "../../shared/Hashing/password-hasher.js";
import ErrorAPI from "../../shared/errors/AppError.js";
async function register({ fullName, email, password }) {
  if (await isRegistered(email)) {
    throw new ErrorAPI("An account with this email already exists", 409);
  }

  const hashedPassword = await hashPassword(password);
  const account = await registerRepo({ fullName, email, hashedPassword });
  return createSessionFor(account);
}

async function login({ email, password }) {
  const account = await loginRepo(email, password);
  return createSessionFor(account);
}

const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

async function createSessionFor(account) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
  await createAuthSession({ userId: account.id, tokenHash, expiresAt });
  return { ...account, token, expiresAt: expiresAt.toISOString() };
}

async function logout(tokenHash) {
  await deleteAuthSession(tokenHash);
}

export default { register, login, logout };
