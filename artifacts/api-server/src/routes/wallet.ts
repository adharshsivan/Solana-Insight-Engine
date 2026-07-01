import { Router } from "express";
import { getWallet, resetWallet } from "../engine/paper-wallet";
import { ResetWalletBody } from "@workspace/api-zod";

const router = Router();

router.get("/", (_req, res) => {
  res.json(getWallet());
});

router.post("/reset", async (req, res) => {
  const parsed = ResetWalletBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const wallet = await resetWallet(parsed.data.startingCapital);
  res.json(wallet);
});

export default router;
