import { Router } from "express";
import { getPools } from "../engine/pools";

const router = Router();

router.get("/", (req, res) => {
  const dex = req.query.dex as string | undefined;
  const token = req.query.token as string | undefined;
  const limit = req.query.limit ? Number(req.query.limit) : 72;
  res.json(getPools(dex, token, limit));
});

export default router;
