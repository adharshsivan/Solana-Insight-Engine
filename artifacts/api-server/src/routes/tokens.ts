import { Router } from "express";
import { getTokens } from "../engine/tokens";

const router = Router();

router.get("/", (req, res) => {
  const minScore = req.query.minScore ? Number(req.query.minScore) : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  res.json(getTokens(minScore, limit));
});

export default router;
