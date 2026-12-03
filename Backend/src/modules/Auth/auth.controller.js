import asyncHandler from "../../shared/utils/async-handler.js";
import authService from "./auth.service.js";

async function register(req, res) {
  const account = await authService.register(req.body);
  res.status(201).json({ success: true, data: account });
}

export default authController(register);
