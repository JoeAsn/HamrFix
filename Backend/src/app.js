import express from "express" ;
import dbHealth from "./config/DB.health.js";
import browse_router from "./modules/Browse/browse.routes.js";
import professionalDetail from "./modules/Professional-Detail/professional-details.router.js";
import authRouter from "./modules/Auth/auth.routes.js";
import residentRouter from "./modules/Accounts/Resident/resident.routes.js";
import professionalAccountRouter from "./modules/Accounts/Professional/professional.routes.js";
import appErrorHander from "./shared/middlewares/error.middleware.js";
import notFound from "./shared/middlewares/not-found.middleware.js";
const app = express() ;
app.use(express.json())
app.get("/health" , dbHealth)
app.use("/api/professionals", browse_router);
app.use("/api" , authRouter)
app.use("/api", residentRouter)
app.use("/api", professionalAccountRouter)
app.use("/api" ,professionalDetail)
app.use(notFound);
app.use(appErrorHander);
export default app ;
