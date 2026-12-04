import asyncHandler from "../../../shared/utils/async-handler.js";
import ErrorAPI from "../../../shared/errors/AppError.js";
import { UpdateResidentInfo } from "./resident.service.js";

async function updateResident(req, res) {
    // The authentication middleware must set req.user.id before this route is used.
    const userId = req.user?.id;
    if (!userId) throw new ErrorAPI("Authentication is required.", 401);

    const resident = await UpdateResidentInfo(req.body, userId);
    res.status(200).json({ success: true, data: resident });
}

export default asyncHandler(updateResident) ;
