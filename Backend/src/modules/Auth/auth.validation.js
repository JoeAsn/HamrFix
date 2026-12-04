import { z } from "zod";
import ErrorAPI from "../../shared/errors/AppError.js";

const registrationSchema = z
  .object({
    fullName: z
      .string({ error: "Full name is required" })
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(50, "Full name must be 50 characters or fewer"),
    email: z
      .string({ error: "Email is required" })
      .trim()
      .min(1, "Email is required")
      .email("Enter a valid email address")
      .max(254, "Email must be 254 characters or fewer"),
    password: z
      .string({ error: "Password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(50, "Password must be 50 characters or fewer"),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string({ error: "Email is required" }).trim().email("Enter a valid email address").max(254),
    password: z.string({ error: "Password is required" }).min(1, "Password is required"),
  })
  .strict();

function validate(schema) {
  return function validateRequest(req, res, next) {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const details = result.error.issues.map(({ path, message }) => ({
        field: path.join("."),
        message,
      }));
      const error = new ErrorAPI(details.map(({ message }) => message).join("; "), 400);
      error.details = details;
      return next(error);
    }

    req.body = result.data;
    next();
  };
}

export const registrationValidation = validate(registrationSchema);
export const loginValidation = validate(loginSchema);
