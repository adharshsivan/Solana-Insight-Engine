import { pgTable, text, real, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const walletTable = pgTable("wallet", {
  id: text("id").primaryKey().default("singleton"),
  balance: real("balance").notNull(),
  startingCapital: real("starting_capital").notNull(),
  totalPnl: real("total_pnl").notNull().default(0),
  totalPnlPct: real("total_pnl_pct").notNull().default(0),
  totalTrades: integer("total_trades").notNull().default(0),
  winningTrades: integer("winning_trades").notNull().default(0),
  losingTrades: integer("losing_trades").notNull().default(0),
  missedOpportunities: integer("missed_opportunities").notNull().default(0),
  totalFeesPaid: real("total_fees_paid").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertWalletSchema = createInsertSchema(walletTable).omit({ updatedAt: true });
export type InsertWallet = z.infer<typeof insertWalletSchema>;
export type Wallet = typeof walletTable.$inferSelect;

export const profitCurveTable = pgTable("profit_curve", {
  id: text("id").primaryKey(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  balance: real("balance").notNull(),
  pnl: real("pnl").notNull(),
});

export const insertProfitCurveSchema = createInsertSchema(profitCurveTable).omit({ timestamp: true });
export type InsertProfitCurve = z.infer<typeof insertProfitCurveSchema>;
export type ProfitCurve = typeof profitCurveTable.$inferSelect;
