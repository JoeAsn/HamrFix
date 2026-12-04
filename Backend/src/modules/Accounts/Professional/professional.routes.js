import express from "express";
import professionalController from "./professional.controller.js";
import requireAuth from "../../../shared/middlewares/require-auth.js";

const professionalRouter = express.Router();

professionalRouter.patch("/professional/edit", requireAuth, professionalController.update);

export default professionalRouter;
