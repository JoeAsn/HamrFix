import asyncHandler from "../../../shared/utils/async-handler.js";
import { updateProfessionalProfile } from "./professional.service.js";

async function update(req, res) {
  const profile = await updateProfessionalProfile(req.body, req.user.id);
  res.status(200).json({ success: true, data: profile });
}

export default {
  update: asyncHandler(update),
};
