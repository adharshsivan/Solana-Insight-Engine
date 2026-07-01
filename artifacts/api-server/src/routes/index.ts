import { Router, type IRouter } from "express";
import healthRouter from "./health";
import opportunitiesRouter from "./opportunities";
import scannersRouter from "./scanners";
import tokensRouter from "./tokens";
import poolsRouter from "./pools";
import walletRouter from "./wallet";
import tradesRouter from "./trades";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/opportunities", opportunitiesRouter);
router.use("/scanners", scannersRouter);
router.use("/tokens", tokensRouter);
router.use("/pools", poolsRouter);
router.use("/wallet", walletRouter);
router.use("/trades", tradesRouter);
router.use("/analytics", analyticsRouter);

export default router;
