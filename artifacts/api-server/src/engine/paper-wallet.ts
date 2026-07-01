import { randomUUID } from "crypto";
import { db } from "@workspace/db";
import { walletTable, tradesTable, profitCurveTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";
import { getOpportunities, markOpportunityExecuted } from "./scanners";
import { simulate } from "./simulation";

export interface TradeData {
  id: string;
  scanner: string;
  tokenPair: string;
  dexA: string;
  dexB: string;
  entryPrice: number;
  exitPrice: number;
  inputAmount: number;
  outputAmount: number;
  pnl: number;
  pnlPct: number;
  fees: number;
  success: boolean;
  executedAt: string;
  holdTimeMs: number;
  slippage: number;
  priorityFee: number;
  failureReason: string | null;
}

export interface WalletData {
  balance: number;
  startingCapital: number;
  totalPnl: number;
  totalPnlPct: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  missedOpportunities: number;
  totalFeesPaid: number;
}

let walletState: WalletData = {
  balance: 100,
  startingCapital: 100,
  totalPnl: 0,
  totalPnlPct: 0,
  totalTrades: 0,
  winningTrades: 0,
  losingTrades: 0,
  missedOpportunities: 0,
  totalFeesPaid: 0,
};

let initialized = false;

export async function initWallet(): Promise<void> {
  try {
    const rows = await db.select().from(walletTable).where(eq(walletTable.id, "singleton"));
    if (rows.length > 0) {
      const r = rows[0];
      walletState = {
        balance: r.balance,
        startingCapital: r.startingCapital,
        totalPnl: r.totalPnl,
        totalPnlPct: r.totalPnlPct,
        totalTrades: r.totalTrades,
        winningTrades: r.winningTrades,
        losingTrades: r.losingTrades,
        missedOpportunities: r.missedOpportunities,
        totalFeesPaid: r.totalFeesPaid,
      };
    } else {
      await db.insert(walletTable).values({
        id: "singleton", balance: 100, startingCapital: 100,
        totalPnl: 0, totalPnlPct: 0, totalTrades: 0,
        winningTrades: 0, losingTrades: 0, missedOpportunities: 0, totalFeesPaid: 0,
      });
    }
    initialized = true;
  } catch (err) {
    logger.error({ err }, "Failed to init wallet");
  }
}

async function persistWallet(): Promise<void> {
  try {
    await db.update(walletTable).set({
      balance: walletState.balance,
      totalPnl: walletState.totalPnl,
      totalPnlPct: walletState.totalPnlPct,
      totalTrades: walletState.totalTrades,
      winningTrades: walletState.winningTrades,
      losingTrades: walletState.losingTrades,
      missedOpportunities: walletState.missedOpportunities,
      totalFeesPaid: walletState.totalFeesPaid,
      updatedAt: new Date(),
    }).where(eq(walletTable.id, "singleton"));
  } catch (err) {
    logger.error({ err }, "Failed to persist wallet");
  }
}

export async function resetWallet(startingCapital: number): Promise<WalletData> {
  walletState = {
    balance: startingCapital,
    startingCapital,
    totalPnl: 0,
    totalPnlPct: 0,
    totalTrades: 0,
    winningTrades: 0,
    losingTrades: 0,
    missedOpportunities: 0,
    totalFeesPaid: 0,
  };
  await db.update(walletTable)
    .set({ ...walletState, id: "singleton", updatedAt: new Date() })
    .where(eq(walletTable.id, "singleton"));
  await db.insert(profitCurveTable).values({
    id: randomUUID(), balance: startingCapital, pnl: 0, timestamp: new Date(),
  });
  return walletState;
}

export function getWallet(): WalletData {
  return { ...walletState };
}

export async function executePaperTrade(): Promise<void> {
  if (!initialized) return;

  // Only execute on opportunities with decent confidence and positive net ROI
  const opps = getOpportunities(undefined, 60, 5).filter(
    o => o.status === "active" && o.netRoi > 0.001
  );
  if (opps.length === 0) {
    walletState.missedOpportunities++;
    return;
  }

  const opp = opps[0];
  // Risk at most 10% of balance, between $1 and $50
  const inputAmount = Math.min(Math.max(walletState.balance * 0.10, 1), 50);
  if (inputAmount < 0.5) return;

  const sim = simulate(inputAmount, opp.spreadPct, opp.confidence, opp.estimatedCompetition);
  const success = Math.random() < sim.successProbability;

  const holdTimeMs = Math.floor(opp.executionWindowMs * (0.3 + Math.random() * 0.5));
  // Fees: gasCostPct + priorityFeePct both as decimals
  const fees = inputAmount * (opp.gasCostPct + opp.priorityFeePct);

  let pnl: number;
  let outputAmount: number;
  let failureReason: string | null = null;

  if (success) {
    // netRoi is decimal fraction: 0.005 = 0.5%
    pnl = inputAmount * opp.netRoi - fees;
    outputAmount = inputAmount + pnl;
  } else {
    failureReason = sim.failureReasons[0] ?? "Transaction failed due to MEV front-running";
    // Failed trades cost the fees only
    pnl = -fees;
    outputAmount = inputAmount + pnl;
  }

  const pnlPct = pnl / inputAmount;

  walletState.balance = Math.max(0, walletState.balance + pnl);
  walletState.totalPnl += pnl;
  walletState.totalPnlPct = ((walletState.balance - walletState.startingCapital) / walletState.startingCapital) * 100;
  walletState.totalTrades++;
  walletState.totalFeesPaid += fees;
  if (success && pnl > 0) walletState.winningTrades++;
  else walletState.losingTrades++;

  markOpportunityExecuted(opp.id);

  try {
    await db.insert(tradesTable).values({
      id: randomUUID(),
      scanner: opp.scanner,
      tokenPair: opp.tokenPair,
      dexA: opp.dexA,
      dexB: opp.dexB,
      entryPrice: opp.priceA ?? 1,
      exitPrice: (opp.priceA ?? 1) * (1 + opp.spreadPct),
      inputAmount,
      outputAmount,
      pnl,
      pnlPct,
      fees,
      success,
      executedAt: new Date(),
      holdTimeMs,
      slippage: sim.slippage,
      priorityFee: sim.priorityFee,
      failureReason,
    });
    await db.insert(profitCurveTable).values({
      id: randomUUID(),
      balance: walletState.balance,
      pnl: walletState.totalPnl,
      timestamp: new Date(),
    });
    await persistWallet();
  } catch (err) {
    logger.error({ err }, "Failed to persist trade");
  }

  logger.info({
    pnl: pnl.toFixed(4),
    success,
    pair: opp.tokenPair,
    netRoi: `${(opp.netRoi * 100).toFixed(3)}%`,
  }, "Paper trade executed");
}
