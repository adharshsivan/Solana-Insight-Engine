import { Router } from "express";
import { getOpportunities, getOpportunityById } from "../engine/scanners";
import { simulate } from "../engine/simulation";

const router = Router();

router.get("/", (req, res) => {
  const scanner = req.query.scanner as string | undefined;
  const minConfidence = req.query.minConfidence ? Number(req.query.minConfidence) : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : 50;

  const opps = getOpportunities(scanner, minConfidence, limit);
  res.json(opps);
});

router.get("/:id", (req, res) => {
  const opp = getOpportunityById(req.params.id);
  if (!opp) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const sim = simulate(100, opp.spreadPct, opp.confidence, opp.estimatedCompetition);
  res.json({ opportunity: opp, simulation: sim });
});

export default router;
