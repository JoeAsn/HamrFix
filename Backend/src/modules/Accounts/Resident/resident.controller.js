import asyncHandler from "../../../shared/utils/async-handler.js";
import ErrorAPI from "../../../shared/errors/AppError.js";
import { GetAccount, UpdateResidentInfo } from "./resident.service.js";

async function getAccount(req, res) {
    const account = await GetAccount(req.user.id);
    res.status(200).json({ success: true, data: account });
}

async function updateResident(req, res) {
    const userId = req.user?.id;
    if (!userId) throw new ErrorAPI("Authentication is required.", 401);

    const resident = await UpdateResidentInfo(req.body, userId);
    res.status(200).json({ success: true, data: resident });
}

export default asyncHandler(updateResident) ;
export const getAccountHandler = asyncHandler(getAccount);
