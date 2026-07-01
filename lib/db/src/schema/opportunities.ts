import { pgTable, text, real, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const competitionEnum = pgEnum("competition_level", ["low", "medium", "high", "extreme"]);
export const opportunityStatusEnum = pgEnum("opportunity_status", ["active", "expired", "executed", "missed"]);

export const opportunitiesTable = pgTable("opportunities", {
  id: text("id").primaryKey(),
  scanner: text("scanner").notNull(),
  tokenPair: text("token_pair").notNull(),
  confidence: real("confidence").notNull(),
  expectedRoi: real("expected_roi").notNull(),
  netRoi: real("net_roi").notNull(),
  executionWindowMs: integer("execution_window_ms").notNull(),
  estimatedCompetition: competitionEnum("estimated_competition").notNull(),
  grade: text("grade").notNull(),
  status: opportunityStatusEnum("status").notNull().default("active"),
  dexA: text("dex_a").notNull(),
  dexB: text("dex_b").notNull(),
  spreadPct: real("spread_pct").notNull(),
  gasCostPct: real("gas_cost_pct").notNull(),
  priorityFeePct: real("priority_fee_pct").notNull(),
  slippagePct: real("slippage_pct").notNull(),
  priceA: real("price_a"),
  priceB: real("price_b"),
  detectedAt: timestamp("detected_at").notNull().defaultNow(),
});

export const insertOpportunitySchema = createInsertSchema(opportunitiesTable).omit({ detectedAt: true });
export type InsertOpportunity = z.infer<typeof insertOpportunitySchema>;
export type Opportunity = typeof opportunitiesTable.$inferSelect;
