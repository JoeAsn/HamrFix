import express from "express";
import updateResident, { getAccountHandler } from "./resident.controller.js";
import requireAuth from "../../../shared/middlewares/require-auth.js";

const residentRouter = express.Router();

residentRouter.get("/account/me", requireAuth, getAccountHandler);
residentRouter.patch("/account/edit", requireAuth, updateResident);

export default residentRouter;
