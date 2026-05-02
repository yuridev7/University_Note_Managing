import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import uesRouter from "./ues.js";
import studentsRouter from "./students.js";
import gradesRouter from "./grades.js";
import statsRouter from "./stats.js";
import authRouter from "./auth.js";
import { authMiddleware } from "../middleware/auth.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);

router.use(authMiddleware);
router.use(uesRouter);
router.use(studentsRouter);
router.use(gradesRouter);
router.use(statsRouter);

export default router;
