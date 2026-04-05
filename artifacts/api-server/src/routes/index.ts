import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import groupsRouter from "./groups";
import expensesRouter, { groupRouter as groupExpensesRouter } from "./expenses";
import settlementsRouter from "./settlements";
import dashboardRouter from "./dashboard";
import upiRouter from "./upi";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/users", usersRouter);
router.use("/groups", groupsRouter);
router.use("/groups/:groupId/expenses", groupExpensesRouter);
router.use("/expenses", expensesRouter);
router.use("/settlements", settlementsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/upi-link", upiRouter);

export default router;
