import { randomUUID } from "crypto";
import { db } from "@workspace/db";
import { walletTable, tradesTable, profitCurveTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";
import { getOpportunities, markOpportunityExecuted } from "./scanners";
import { simulate } from "./simulation";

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
        winningTrades: 0, losingTrades: 0,
        missedOpportunities: 0, totalFeesPaid: 0,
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

/**
 * Hyper-aggressive paper trader:
 * - Prioritizes live-data opportunities over synthetic ones
 * - Scales position size with confidence (higher confidence = larger bet)
 * - Trades up to 3 opportunities per cycle when capital allows
 * - min trade $3, max 30% of balance
 */
export async function executePaperTrade(): Promise<void> {
  if (!initialized) return;

  // Get best active opportunities sorted by confidence × netRoi
  const allOpps = getOpportunities(undefined, 58, 10).filter(
    o => o.status === "active" && o.netRoi > 0.0008
  );

  if (allOpps.length === 0) {
    walletState.missedOpportunities++;
    return;
  }

  // Execute up to 2 trades per cycle (sniper style — take the best shots)
  const toExecute = allOpps.slice(0, 2);

  for (const opp of toExecute) {
    if (walletState.balance < 3) break;

    // Size position aggressively based on confidence and data quality
    const baseRisk = opp.dataSource === "live" ? 0.20 : 0.12;
    const confBonus = (opp.confidence - 58) / 100; // 0-0.40 boost
    const riskFraction = Math.min(0.30, baseRisk + confBonus * 0.15);
    const inputAmount = Math.min(
      Math.max(walletState.balance * riskFraction, 3),
      walletState.balance * 0.30,
    );

    if (inputAmount < 2) continue;

    const sim = simulate(inputAmount, opp.spreadPct, opp.confidence, opp.estimatedCompetition);
    const success = Math.random() < sim.successProbability;

    const holdTimeMs = Math.floor(opp.executionWindowMs * (0.2 + Math.random() * 0.5));
    const fees = inputAmount * (opp.gasCostPct + opp.priorityFeePct);

    let pnl: number;
    let outputAmount: number;
    let failureReason: string | null = null;

    if (success) {
      pnl = inputAmount * opp.netRoi - fees;
      outputAmount = inputAmount + pnl;
    } else {
      failureReason = sim.failureReasons[0] ?? "MEV front-run or partial fill";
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

      // Record profit curve point every 2nd trade to limit DB writes
      if (walletState.totalTrades % 2 === 0) {
        await db.insert(profitCurveTable).values({
          id: randomUUID(),
          balance: walletState.balance,
          pnl: walletState.totalPnl,
          timestamp: new Date(),
        });
      }

      await persistWallet();
    } catch (err) {
      logger.error({ err }, "Failed to persist trade");
    }

    logger.info({
      pnl: pnl.toFixed(4),
      success,
      pair: opp.tokenPair,
      netRoi: `${(opp.netRoi * 100).toFixed(3)}%`,
      inputAmount: inputAmount.toFixed(2),
      dataSource: opp.dataSource,
    }, "Paper trade executed");
  }
}
