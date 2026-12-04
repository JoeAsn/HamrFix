import express from "express" ;
import { loginValidation, registrationValidation } from "./auth.validation.js";
import authController from "./auth.controller.js";
const authRouter = express.Router() ;
authRouter.post("/signup", registrationValidation, authController.register);
authRouter.post("/login", loginValidation, authController.login);
export default authRouter ;
