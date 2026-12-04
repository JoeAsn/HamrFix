import pool from "../../config/database.js";
import ErrorAPI from "../../shared/errors/AppError.js";
import { verifyPassword } from "../../shared/Hashing/password-hasher.js";
export async function registerRepo({ fullName, email, hashedPassword }) {
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name AS full_name, email`,
      [fullName, email, hashedPassword]
    );

    const user = rows[0];
    return {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
    };
  } catch (error) {
    if (error.code === "23505") {
      throw new ErrorAPI("An account with this email already exists", 409);
    }

    throw error;
  }
}
export async function isRegistered(email) {
  const user = await pool.query(`SELECT email FROM users WHERE email = $1` , [email]) ;
  return user.rowCount > 0;
}
export async function loginRepo(email, password) {
  const { rows } = await pool.query(
    `SELECT id, name AS full_name, email, password_hash
     FROM users
     WHERE email = $1`,
    [email]
  );
  const user = rows[0];

  if (!user || !(await verifyPassword(user.password_hash, password))) {
    throw new ErrorAPI("Invalid email or password", 401);
  }

  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
  };
}

export async function createAuthSession({ userId, tokenHash, expiresAt }) {
  await pool.query(
    `INSERT INTO auth_sessions (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  );
}

export async function findActiveAuthSession(tokenHash) {
  const { rows } = await pool.query(
    `SELECT u.id, u.email
     FROM auth_sessions AS s
     JOIN users AS u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
    [tokenHash]
  );
  return rows[0] ?? null;
}

export async function deleteAuthSession(tokenHash) {
  await pool.query("DELETE FROM auth_sessions WHERE token_hash = $1", [tokenHash]);
}
