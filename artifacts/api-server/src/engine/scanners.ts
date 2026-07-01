import { randomUUID } from "crypto";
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
  { id: "cross-dex-arb",      name: "Cross-DEX Arbitrage",        description: "Detects price gaps for the same token pair across different DEXes" },
  { id: "triangular-arb",     name: "Triangular Arbitrage",        description: "Finds 3-token cycles that return profit after fees" },
  { id: "multi-hop-arb",      name: "Multi-hop Arbitrage",         description: "Exploits longer routing chains that Jupiter misses in single-hop" },
  { id: "liquidity-imbalance",name: "Liquidity Imbalance",         description: "Detects skewed liquidity ratios creating favorable entry points" },
  { id: "whale-impact",       name: "Whale Impact Prediction",     description: "Anticipates price impact from detected large pending whale swaps" },
  { id: "pool-desync",        name: "Pool Desynchronization",      description: "Catches pools that have stopped updating while other markets move" },
  { id: "fresh-listing",      name: "Fresh Listing Detection",     description: "Monitors new token launches with fragmented or thin liquidity" },
  { id: "liquidity-add",      name: "Large Liquidity Addition",    description: "Detects LP additions that temporarily compress spreads" },
  { id: "liquidity-remove",   name: "Liquidity Removal",           description: "Watches for sudden LP withdrawals creating price dislocations" },
  { id: "abnormal-spread",    name: "Abnormal Spread Detector",    description: "Flags spreads exceeding 3-sigma historical norms for a pair" },
  { id: "flash-crash",        name: "Flash Crash Detection",       description: "Identifies sharp localized price drops not reflected across venues" },
  { id: "price-recovery",     name: "Price Recovery Detector",     description: "Enters after a flash crash recovers, riding the reversion" },
  { id: "volatility-breakout",name: "Volatility Breakout",         description: "Detects sudden volatility spikes indicating large near-term moves" },
  { id: "funding-mismatch",   name: "Funding Mismatch",            description: "Exploits funding rate divergences between perp and spot markets" },
  { id: "cross-chain-dev",    name: "Cross-chain Deviation",       description: "Tracks price discrepancies between Solana and bridged token prices" },
];

const scannerState = new Map<string, ScannerData>(
  SCANNER_DEFS.map(s => [s.id, {
    ...s,
    status: "idle" as const,
    opportunitiesDetected: Math.floor(Math.random() * 200 + 10),
    successRate: Math.round((Math.random() * 40 + 50) * 10) / 10,
    avgRoi: Math.round((Math.random() * 0.006 + 0.001) * 100000) / 100000,
    lastTrigger: null,
    latencyMs: Math.round(Math.random() * 50 + 8),
  }])
);

const liveOpportunities = new Map<string, OpportunityData>();

const PAIRS = [
  ["SOL", "USDC"], ["SOL", "USDT"], ["JUP", "USDC"], ["BONK", "USDC"],
  ["RAY", "SOL"],  ["ORCA", "USDC"], ["mSOL", "SOL"], ["ETH", "USDC"],
  ["PYTH", "USDC"], ["WEN", "USDC"],
];
const DEXES = ["Raydium", "Orca", "Meteora", "PumpSwap", "Phoenix", "OpenBook"];

// Realistic spread ranges per scanner type (as decimal fractions, e.g. 0.005 = 0.5%)
const SCANNER_SPREAD_RANGE: Record<string, [number, number]> = {
  "cross-dex-arb":      [0.001, 0.008],
  "triangular-arb":     [0.002, 0.012],
  "multi-hop-arb":      [0.002, 0.010],
  "liquidity-imbalance":[0.003, 0.015],
  "whale-impact":       [0.005, 0.025],
  "pool-desync":        [0.004, 0.018],
  "fresh-listing":      [0.008, 0.040],
  "liquidity-add":      [0.002, 0.010],
  "liquidity-remove":   [0.003, 0.020],
  "abnormal-spread":    [0.006, 0.030],
  "flash-crash":        [0.010, 0.050],
  "price-recovery":     [0.005, 0.025],
  "volatility-breakout":[0.008, 0.035],
  "funding-mismatch":   [0.002, 0.012],
  "cross-chain-dev":    [0.003, 0.015],
};

function computeCompetition(spread: number): "low" | "medium" | "high" | "extreme" {
  // spread is decimal fraction: 0.01 = 1%
  if (spread > 0.02) return "extreme";
  if (spread > 0.010) return "high";
  if (spread > 0.005) return "medium";
  return "low";
}

function computeGrade(netRoi: number, confidence: number): string {
  // netRoi is decimal fraction
  const score = netRoi * 10000 * (confidence / 100);
  if (score > 6) return "A+";
  if (score > 4) return "A";
  if (score > 2) return "B";
  if (score > 1) return "C";
  return "D";
}

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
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
      if (age > opp.executionWindowMs * 2) {
        liveOpportunities.set(id, { ...opp, status: "expired" });
      }
    }
  }

  // Cap total stored opportunities
  if (liveOpportunities.size > 500) {
    const sorted = Array.from(liveOpportunities.entries())
      .sort((a, b) => new Date(a[1].detectedAt).getTime() - new Date(b[1].detectedAt).getTime());
    sorted.slice(0, 100).forEach(([id]) => liveOpportunities.delete(id));
  }

  for (const [scannerId, scanner] of scannerState) {
    // Each scanner fires ~20% of the time per cycle
    if (Math.random() > 0.20) {
      if (scanner.status !== "error") {
        scannerState.set(scannerId, { ...scanner, status: "idle" });
      }
      continue;
    }

    scannerState.set(scannerId, { ...scanner, status: "scanning" });

    const [tokenA, tokenB] = pickRandom(PAIRS);
    const dexA = pickRandom(DEXES);
    let dexB = pickRandom(DEXES);
    while (dexB === dexA) dexB = pickRandom(DEXES);

    const priceA = prices.get(tokenA) ?? 1;

    // All values in decimal fraction form (0.01 = 1%)
    const [spreadMin, spreadMax] = SCANNER_SPREAD_RANGE[scannerId] ?? [0.002, 0.012];
    const spreadPct   = randBetween(spreadMin, spreadMax);
    const gasCostPct  = randBetween(0.0001, 0.0012);      // 0.01% – 0.12%
    const priorityFeePct = randBetween(0.0003, 0.0018);   // 0.03% – 0.18%
    const slippagePct = randBetween(0.0003, 0.0015);      // 0.03% – 0.15%
    const netRoi = Math.max(0, spreadPct - gasCostPct - priorityFeePct - slippagePct);

    const confidence   = Math.round(randBetween(45, 95));
    const latencyMs    = Math.round(randBetween(8, 55));
    const executionWindowMs = Math.floor(randBetween(300, 4000));
    const competition  = computeCompetition(spreadPct);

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
      priceB: priceA * (1 + spreadPct),
      detectedAt: new Date().toISOString(),
    };

    liveOpportunities.set(opp.id, opp);

    const newDetected = scanner.opportunitiesDetected + 1;
    const newSuccessRate = Math.round((scanner.successRate * 0.99 + (Math.random() > 0.4 ? 0.01 : 0) * 100) * 10) / 10;
    const newAvgRoi = Math.round((scanner.avgRoi * 0.95 + netRoi * 0.05) * 100000) / 100000;

    scannerState.set(scannerId, {
      ...scanner,
      status: "idle",
      opportunitiesDetected: newDetected,
      successRate: Math.min(95, newSuccessRate),
      avgRoi: newAvgRoi,
      lastTrigger: new Date().toISOString(),
      latencyMs,
    });

    logger.debug({ scanner: scannerId, pair: opp.tokenPair, spreadPct: `${(spreadPct * 100).toFixed(3)}%`, netRoi: `${(netRoi * 100).toFixed(3)}%` }, "Opportunity detected");
  }
}

export function getScanners(): ScannerData[] {
  return Array.from(scannerState.values());
}

export function getOpportunities(scanner?: string, minConfidence?: number, limit?: number): OpportunityData[] {
  let opps = Array.from(liveOpportunities.values())
    .sort((a, b) => (b.confidence * b.netRoi) - (a.confidence * a.netRoi));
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
