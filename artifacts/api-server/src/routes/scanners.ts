import { Router } from "express";
import { getScanners } from "../engine/scanners";

const router = Router();

router.get("/", (_req, res) => {
  res.json(getScanners());
});

export default router;
