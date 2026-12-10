import { Router, type IRouter } from "express";
import healthRouter from "./health";
import migratedApiRouter from "./migrated-api";

const router: IRouter = Router();

router.use(healthRouter);
router.use(migratedApiRouter);

export default router;
