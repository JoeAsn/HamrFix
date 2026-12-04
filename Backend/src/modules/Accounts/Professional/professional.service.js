import ErrorAPI from "../../../shared/errors/AppError.js";
import { upsertProfessionalProfile } from "./professional.repository.js";

const PROFESSIONAL_FIELDS = new Set(["profession", "category", "bio", "phone", "telegram", "services"]);

export async function updateProfessionalProfile(data, userId) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new ErrorAPI("Professional profile data must be an object.", 400);
  }

  const unsupportedFields = Object.keys(data).filter((field) => !PROFESSIONAL_FIELDS.has(field));
  if (unsupportedFields.length) {
    throw new ErrorAPI(`Unsupported professional profile field: ${unsupportedFields.join(", ")}.`, 400);
  }

  if (typeof data.profession !== "string") {
    throw new ErrorAPI("Profession must be between 2 and 150 characters.", 400);
  }
  const profession = data.profession.trim();
  if (profession.length < 2 || profession.length > 150) {
    throw new ErrorAPI("Profession must be between 2 and 150 characters.", 400);
  }

  if (typeof data.phone !== "string" || data.phone.trim().length === 0 || data.phone.length > 30) {
    throw new ErrorAPI("A contact phone of 30 characters or fewer is required.", 400);
  }

  if (data.bio !== undefined && (typeof data.bio !== "string" || data.bio.length > 5000)) {
    throw new ErrorAPI("Overview must be a string of 5,000 characters or fewer.", 400);
  }

  if (data.telegram !== undefined && (typeof data.telegram !== "string" || data.telegram.length > 100)) {
    throw new ErrorAPI("Telegram must be a string of 100 characters or fewer.", 400);
  }

  if (typeof data.category !== "string" || data.category.trim().length === 0 || data.category.length > 100) {
    throw new ErrorAPI("Choose a valid professional category.", 400);
  }

  if (!Array.isArray(data.services) || data.services.length === 0 || data.services.length > 20) {
    throw new ErrorAPI("Add between 1 and 20 services.", 400);
  }

  const services = data.services.map((service, index) => {
    if (!service || typeof service !== "object" || Array.isArray(service)) {
      throw new ErrorAPI(`Service ${index + 1} must be an object.`, 400);
    }
    if (typeof service.name !== "string" || service.name.trim().length === 0 || service.name.trim().length > 100) {
      throw new ErrorAPI(`Service ${index + 1} needs a name of 1 to 100 characters.`, 400);
    }
    if (service.description !== undefined && (typeof service.description !== "string" || service.description.length > 5000)) {
      throw new ErrorAPI(`Service ${index + 1} description must be 5,000 characters or fewer.`, 400);
    }
    return {
      name: service.name.trim(),
      details: service.description?.trim() || null,
    };
  });

  const serviceNames = services.map(({ name }) => name.toLocaleLowerCase());
  if (new Set(serviceNames).size !== serviceNames.length) {
    throw new ErrorAPI("Service names must be unique within the profile.", 400);
  }

  return upsertProfessionalProfile({
    userId,
    profession,
    overview: data.bio?.trim() || null,
    contactPhone: data.phone.trim(),
    telegram: data.telegram?.trim() || null,
    category: data.category.trim(),
    services,
  });
}
