import express from "express" ;
import { loginValidation, registrationValidation } from "./auth.validation.js";
import authController from "./auth.controller.js";
import requireAuth from "../../shared/middlewares/require-auth.js";
const authRouter = express.Router() ;
authRouter.post("/signup", registrationValidation, authController.register);
authRouter.post("/login", loginValidation, authController.login);
authRouter.post("/logout", requireAuth, authController.logout);
export default authRouter ;
