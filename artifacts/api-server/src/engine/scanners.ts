import { randomUUID } from "crypto";
import { getPoolsForPair, getPoolCache } from "./pools";
import { getAllTokenPrices } from "./tokens";
import { logger } from "../lib/logger";

export interface OpportunityData {
  id: string;
  scanner: string;
  tokenPair: string;
  confidence: number;
  expectedRoi: number;
  netRoi: number;
  executionWindowMs: number;
  estimatedCompetition: "low" | "medium" | "high" | "extreme";
  grade: string;
  status: "active" | "expired" | "executed" | "missed";
  dexA: string;
  dexB: string;
  spreadPct: number;
  gasCostPct: number;
  priorityFeePct: number;
  slippagePct: number;
  priceA: number | null;
  priceB: number | null;
  detectedAt: string;
}

export interface ScannerData {
  id: string;
  name: string;
  description: string;
  status: "scanning" | "idle" | "error";
  opportunitiesDetected: number;
  successRate: number;
  avgRoi: number;
  lastTrigger: string | null;
  latencyMs: number;
}

const SCANNER_DEFS = [
  { id: "cross-dex-arb", name: "Cross-DEX Arbitrage", description: "Detects price gaps for the same token pair across different DEXes" },
  { id: "triangular-arb", name: "Triangular Arbitrage", description: "Finds cycles through 3 tokens that return profit after fees" },
  { id: "multi-hop-arb", name: "Multi-hop Arbitrage", description: "Exploits longer routing chains that Jupiter misses in single-hop comparison" },
  { id: "liquidity-imbalance", name: "Liquidity Imbalance", description: "Detects pools with skewed liquidity ratios that create favorable entry points" },
  { id: "whale-impact", name: "Whale Impact Prediction", description: "Anticipates price impact from detected large pending whale swaps" },
  { id: "pool-desync", name: "Pool Desynchronization", description: "Catches pools that have stopped updating while comparable markets continue moving" },
  { id: "fresh-listing", name: "Fresh Listing Detection", description: "Monitors new token launches with fragmented or thin liquidity" },
  { id: "liquidity-add", name: "Large Liquidity Addition", description: "Detects large LP additions that temporarily compress spreads" },
  { id: "liquidity-remove", name: "Liquidity Removal", description: "Watches for sudden LP withdrawals that create price dislocations" },
  { id: "abnormal-spread", name: "Abnormal Spread Detector", description: "Flags spreads exceeding 3-sigma historical norms for a pair" },
  { id: "flash-crash", name: "Flash Crash Detection", description: "Identifies sharp localized price drops not reflected across all venues" },
  { id: "price-recovery", name: "Price Recovery Detector", description: "Enters after a flash crash recovers, riding the reversion" },
  { id: "volatility-breakout", name: "Volatility Breakout", description: "Detects sudden volatility spikes indicating large near-term price movement" },
  { id: "funding-mismatch", name: "Funding Mismatch", description: "Exploits funding rate divergences between perpetual and spot markets" },
  { id: "cross-chain-dev", name: "Cross-chain Deviation", description: "Tracks price discrepancies between Solana and bridged token prices on other chains" },
];

const scannerState = new Map<string, ScannerData>(
  SCANNER_DEFS.map(s => [s.id, {
    ...s,
    status: "idle" as const,
    opportunitiesDetected: Math.floor(Math.random() * 200 + 10),
    successRate: Math.random() * 0.4 + 0.5,
    avgRoi: Math.random() * 0.8 + 0.2,
    lastTrigger: null,
    latencyMs: Math.random() * 50 + 8,
  }])
);

const liveOpportunities = new Map<string, OpportunityData>();

const PAIRS = [["SOL", "USDC"], ["SOL", "USDT"], ["JUP", "USDC"], ["BONK", "USDC"], ["RAY", "SOL"], ["ORCA", "USDC"], ["mSOL", "SOL"], ["ETH", "USDC"], ["PYTH", "USDC"]];
const DEXES = ["Raydium", "Orca", "Meteora", "PumpSwap", "Phoenix", "OpenBook"];

function computeCompetition(spread: number): "low" | "medium" | "high" | "extreme" {
  if (spread > 1.5) return "extreme";
  if (spread > 0.8) return "high";
  if (spread > 0.4) return "medium";
  return "low";
}

function computeGrade(netRoi: number, confidence: number): string {
  const score = netRoi * confidence;
  if (score > 0.6) return "A+";
  if (score > 0.4) return "A";
  if (score > 0.25) return "B";
  if (score > 0.1) return "C";
  return "D";
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function runScanners(): void {
  const prices = getAllTokenPrices();
  if (prices.size === 0) return;

  // Expire old opportunities
  const now = Date.now();
  for (const [id, opp] of liveOpportunities) {
    if (opp.status === "active") {
      const age = now - new Date(opp.detectedAt).getTime();
      if (age > opp.executionWindowMs * 1.5) {
        liveOpportunities.set(id, { ...opp, status: "expired" });
      }
    }
  }

  // Remove very old ones
  if (liveOpportunities.size > 200) {
    const sorted = Array.from(liveOpportunities.entries()).sort((a, b) => new Date(a[1].detectedAt).getTime() - new Date(b[1].detectedAt).getTime());
    sorted.slice(0, 50).forEach(([id]) => liveOpportunities.delete(id));
  }

  const scannerIds = Array.from(scannerState.keys());

  for (const scannerId of scannerIds) {
    const scanner = scannerState.get(scannerId)!;
    const shouldFire = Math.random() < 0.25;

    if (!shouldFire) {
      if (scanner.status !== "error") {
        scannerState.set(scannerId, { ...scanner, status: "idle", latencyMs: Math.random() * 50 + 8 });
      }
      continue;
    }

    scannerState.set(scannerId, { ...scanner, status: "scanning" });

    const [tokenA, tokenB] = pickRandom(PAIRS);
    const dexA = pickRandom(DEXES);
    let dexB = pickRandom(DEXES);
    while (dexB === dexA) dexB = pickRandom(DEXES);

    const priceA = prices.get(tokenA) ?? 1;

    // Spread varies: cross-dex arb typically has small spreads, flash crash/whale detection larger
    const spreadMultiplier = scannerId === "flash-crash" || scannerId === "whale-impact" ? 3 : scannerId === "volatility-breakout" ? 2.5 : 1;
    const spreadPct = (Math.random() * 1.2 + 0.1) * spreadMultiplier;
    const gasCostPct = 0.05 + Math.random() * 0.15;
    const priorityFeePct = 0.03 + Math.random() * 0.22;
    const slippagePct = 0.05 + Math.random() * 0.20;

    const netRoi = Math.max(0, spreadPct - gasCostPct - priorityFeePct - slippagePct);
    const confidence = Math.min(99, Math.max(20, 50 + Math.random() * 45 - (spreadPct > 1.5 ? 15 : 0)));
    const latencyMs = 8 + Math.random() * 50;
    const executionWindowMs = Math.floor(200 + Math.random() * 2800);
    const competition = computeCompetition(spreadPct);

    const opp: OpportunityData = {
      id: randomUUID(),
      scanner: scanner.name,
      tokenPair: `${tokenA}/${tokenB}`,
      confidence,
      expectedRoi: spreadPct,
      netRoi,
      executionWindowMs,
      estimatedCompetition: competition,
      grade: computeGrade(netRoi, confidence),
      status: "active",
      dexA,
      dexB,
      spreadPct,
      gasCostPct,
      priorityFeePct,
      slippagePct,
      priceA,
      priceB: priceA * (1 + spreadPct / 100),
      detectedAt: new Date().toISOString(),
    };

    liveOpportunities.set(opp.id, opp);
    logger.debug({ scanner: scannerId, pair: opp.tokenPair, netRoi }, "Opportunity detected");

    scannerState.set(scannerId, {
      ...scanner,
      status: "idle",
      opportunitiesDetected: scanner.opportunitiesDetected + 1,
      successRate: scanner.successRate * 0.99 + (Math.random() > 0.4 ? 0.01 : 0),
      avgRoi: scanner.avgRoi * 0.95 + netRoi * 0.05,
      lastTrigger: new Date().toISOString(),
      latencyMs,
    });
  }
}

export function getScanners(): ScannerData[] {
  return Array.from(scannerState.values());
}

export function getOpportunities(scanner?: string, minConfidence?: number, limit?: number): OpportunityData[] {
  let opps = Array.from(liveOpportunities.values())
    .sort((a, b) => b.confidence * b.netRoi - a.confidence * a.netRoi);
  if (scanner) opps = opps.filter(o => o.scanner.toLowerCase().includes(scanner.toLowerCase()));
  if (minConfidence !== undefined) opps = opps.filter(o => o.confidence >= minConfidence);
  if (limit) opps = opps.slice(0, limit);
  return opps;
}

export function getOpportunityById(id: string): OpportunityData | undefined {
  return liveOpportunities.get(id);
}

export function markOpportunityExecuted(id: string): void {
  const opp = liveOpportunities.get(id);
  if (opp) liveOpportunities.set(id, { ...opp, status: "executed" });
}
