import { Router, type IRouter } from "express";
import healthRouter from "./health";
import essayAiRouter from "./essayai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(essayAiRouter);

export default router;
