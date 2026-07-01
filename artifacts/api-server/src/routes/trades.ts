import { Router } from "express";
import { db } from "@workspace/db";
import { tradesTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const scanner = req.query.scanner as string | undefined;

  let rows = await db.select().from(tradesTable).orderBy(desc(tradesTable.executedAt)).limit(limit);
  if (scanner) {
    rows = rows.filter(r => r.scanner.toLowerCase().includes(scanner.toLowerCase()));
  }

  res.json(rows.map(r => ({
    ...r,
    executedAt: r.executedAt.toISOString(),
    failureReason: r.failureReason ?? null,
  })));
});

export default router;
