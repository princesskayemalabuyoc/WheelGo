import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import vehiclesRouter from "./vehicles";
import bookingsRouter from "./bookings";
import rentalsRouter from "./rentals";
import usersRouter from "./users";
import receiptsRouter from "./receipts";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(vehiclesRouter);
router.use(bookingsRouter);
router.use(rentalsRouter);
router.use(usersRouter);
router.use(receiptsRouter);
router.use(dashboardRouter);

export default router;
