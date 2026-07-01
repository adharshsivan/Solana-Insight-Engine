import { pgTable, text, real, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tradesTable = pgTable("trades", {
  id: text("id").primaryKey(),
  scanner: text("scanner").notNull(),
  tokenPair: text("token_pair").notNull(),
  dexA: text("dex_a").notNull(),
  dexB: text("dex_b").notNull(),
  entryPrice: real("entry_price").notNull(),
  exitPrice: real("exit_price").notNull(),
  inputAmount: real("input_amount").notNull(),
  outputAmount: real("output_amount").notNull(),
  pnl: real("pnl").notNull(),
  pnlPct: real("pnl_pct").notNull(),
  fees: real("fees").notNull(),
  success: boolean("success").notNull(),
  executedAt: timestamp("executed_at").notNull().defaultNow(),
  holdTimeMs: integer("hold_time_ms").notNull(),
  slippage: real("slippage").notNull(),
  priorityFee: real("priority_fee").notNull(),
  failureReason: text("failure_reason"),
});

export const insertTradeSchema = createInsertSchema(tradesTable).omit({ executedAt: true });
export type InsertTrade = z.infer<typeof insertTradeSchema>;
export type Trade = typeof tradesTable.$inferSelect;
