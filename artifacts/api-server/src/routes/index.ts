import { Router, type IRouter } from "express";
import healthRouter from "./health";
import deanListRouter from "./dean-list";
import workshopsRouter from "./workshops";
import settingsRouter from "./settings";
import operationsRouter from "./operations";
import impactRouter from "./impact";
import feedbackRouter from "./feedback";

const router: IRouter = Router();

router.use(healthRouter);
router.use(deanListRouter);
router.use(workshopsRouter);
router.use(settingsRouter);
router.use(operationsRouter);
router.use(impactRouter);
router.use(feedbackRouter);

export default router;
