import pool from "../../config/database.js";
import ErrorAPI from "../../shared/errors/AppError.js";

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
