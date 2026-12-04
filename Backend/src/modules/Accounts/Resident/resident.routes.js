import express from "express";
import residentController from "./resident.controller.js";

const residentRouter = express.Router();

// Mount authentication middleware before this handler when it is added.
residentRouter.patch("/account/edit", residentController.updateResident);

export default residentRouter;
