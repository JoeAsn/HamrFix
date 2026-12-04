import { createHash } from "node:crypto";
import ErrorAPI from "../errors/AppError.js";
import { findActiveAuthSession } from "../../modules/Auth/auth.repository.js";

export default async function requireAuth(req, res, next) {
  const authorization = req.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+([A-Za-z0-9_-]{40,})$/i);
  if (!match) return next(new ErrorAPI("Authentication is required.", 401));

  try {
    const tokenHash = createHash("sha256").update(match[1]).digest("hex");
    const account = await findActiveAuthSession(tokenHash);
    if (!account) return next(new ErrorAPI("Token is invalid or expired.", 401));

    req.user = { id: account.id, email: account.email };
    req.authTokenHash = tokenHash;
    return next();
  } catch (error) {
    return next(error);
  }
}
