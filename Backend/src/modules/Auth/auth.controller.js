import asyncHandler from "../../shared/utils/async-handler.js";
import authService from "./auth.service.js";

async function register(req, res) {
  const account = await authService.register(req.body);
  res.status(201).json({ success: true, data: account });
}

async function login(req, res) {
  const account = await authService.login(req.body);
  res.status(200).json({ success: true, data: account });
}

export default {
  register: asyncHandler(register),
  login: asyncHandler(login),
};
