import { Router, type IRouter } from "express";
import healthRouter from "./health";
import uesRouter from "./ues";
import studentsRouter from "./students";
import gradesRouter from "./grades";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(uesRouter);
router.use(studentsRouter);
router.use(gradesRouter);
router.use(statsRouter);

export default router;
