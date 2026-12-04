import express from "express";
import residentController from "./resident.controller.js";
import requireAuth from "../../../shared/middlewares/require-auth.js";

const residentRouter = express.Router();

residentRouter.patch("/account/edit", requireAuth, residentController.updateResident);

export default residentRouter;
