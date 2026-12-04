import { isRegistered, loginRepo, registerRepo } from "./auth.repository.js";
import { hashPassword } from "../../shared/Hashing/password-hasher.js";
import ErrorAPI from "../../shared/errors/AppError.js";
async function register({ fullName, email, password }) {
  if (await isRegistered(email)) {
    throw new ErrorAPI("An account with this email already exists", 409);
  }

  const hashedPassword = await hashPassword(password);
  return registerRepo({ fullName, email, hashedPassword });
}

async function login({ email, password }) {
  return loginRepo(email, password);
}

export default { register, login };
