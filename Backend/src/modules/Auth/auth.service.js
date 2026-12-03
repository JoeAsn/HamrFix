import { registerRepo } from "./auth.repository.js";
import { hashPassword } from "../../shared/Hashing/password-hasher.js";
async function register({ fullName, email, password }) {
  const hashedPassword = await hashPassword(password);
  return registerRepo({ fullName, email, hashedPassword });
}

export default { register };
