import ErrorAPI from "../../../shared/errors/AppError.js";
import {
    findLocationByName,
    getAccountByUserId,
    updateResidentInfo as updateResidentInfoRepo,
} from "./resident.repository.js";

const RESIDENT_FIELDS = new Set(["name", "phone", "area"]);

export async function GetAccount(userId) {
    const account = await getAccountByUserId(userId);
    if (!account) throw new ErrorAPI("Account not found.", 404);
    return account;
}

export async function UpdateResidentInfo(data, userId){
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new ErrorAPI("Resident profile data must be an object.", 400);
    }

    const unknownFields = Object.keys(data).filter((field) => !RESIDENT_FIELDS.has(field));
    if (unknownFields.length) {
        throw new ErrorAPI(`Unsupported resident profile field: ${unknownFields.join(", ")}.`, 400);
    }

    const updates = {};
    if (Object.hasOwn(data, "name")) {
        if (typeof data.name !== "string" || data.name.trim().length < 2 || data.name.trim().length > 150) {
            throw new ErrorAPI("Name must be between 2 and 150 characters.", 400);
        }
        updates.name = data.name.trim();
    }
    if (Object.hasOwn(data, "phone")) {
        if (typeof data.phone !== "string" || data.phone.length > 30) {
            throw new ErrorAPI("Phone must be a string of 30 characters or fewer.", 400);
        }
        updates.phone = data.phone.trim() || null;
    }
    if (Object.hasOwn(data, "area")) {
        if (typeof data.area !== "string" || data.area.length > 100) {
            throw new ErrorAPI("Area must be a string of 100 characters or fewer.", 400);
        }
        updates.locationName = data.area.trim() || null;
        if (updates.locationName !== null && !(await findLocationByName(updates.locationName))) {
            throw new ErrorAPI("Choose a valid sub-city.", 400);
        }
    }
    if (Object.keys(updates).length === 0) {
        throw new ErrorAPI("Provide at least one resident profile field to update.", 400);
    }

    const resident = await updateResidentInfoRepo({ userId, ...updates });
    if (!resident) throw new ErrorAPI("Resident account not found.", 404);
    return resident;
}
