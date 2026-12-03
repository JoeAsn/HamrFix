import express from "express" ;
import registrationValidation from "./auth.validation.js";
import authController from "./auth.controller.js";
const authRouter = express.Router() ;
authRouter.post("/signup", registrationValidation, authController);
export default authRouter ;
