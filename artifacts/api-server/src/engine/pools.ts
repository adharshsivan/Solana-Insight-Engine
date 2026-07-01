import { logger } from "../lib/logger";
import { getAllTokenPrices } from "./tokens";

export interface PoolData {
  id: string;
  dex: string;
  tokenA: string;
  tokenB: string;
  tokenPair: string;
  priceA: number;
  priceB: number;
  liquidity: number;
  volume24h: number;
  fee: number;
  lastUpdate: string;
  tvl: number;
  spread: number | null;
}

const DEXES = ["Raydium", "Orca", "Meteora", "PumpSwap", "Phoenix", "OpenBook"];
const PAIRS = [
  ["SOL", "USDC"], ["SOL", "USDT"], ["JUP", "USDC"], ["RAY", "SOL"],
  ["BONK", "SOL"], ["BONK", "USDC"], ["ORCA", "USDC"], ["mSOL", "SOL"],
  ["ETH", "USDC"], ["PYTH", "USDC"], ["WEN", "USDC"], ["JUP", "SOL"],
];

const DEX_FEES: Record<string, number> = {
  Raydium: 0.25, Orca: 0.30, Meteora: 0.20, PumpSwap: 0.35, Phoenix: 0.10, OpenBook: 0.08,
};

const poolCache = new Map<string, PoolData>();
let lastRefresh = 0;

function jitter(val: number, pct: number): number {
  return val * (1 + (Math.random() - 0.5) * pct);
}

function buildPoolId(dex: string, a: string, b: string): string {
  return `${dex.toLowerCase()}-${a.toLowerCase()}-${b.toLowerCase()}`;
}

function generatePool(dex: string, tokenA: string, tokenB: string, prices: Map<string, number>): PoolData {
  const id = buildPoolId(dex, tokenA, tokenB);
  const priceA = prices.get(tokenA) ?? 1;
  const priceB = prices.get(tokenB) ?? 1;
  const existing = poolCache.get(id);
  
  const baseLiquidity = existing?.liquidity ?? (Math.random() * 80_000_000 + 5_000_000);
  const baseVolume = existing?.volume24h ?? (Math.random() * 40_000_000 + 1_000_000);
  const baseTvl = existing?.tvl ?? (Math.random() * 60_000_000 + 2_000_000);

  const slipFactor = 1 + (Math.random() - 0.5) * 0.004;

  const spread = Math.abs((priceA / priceB - (existing ? existing.priceA / existing.priceB : priceA / priceB))) * 100;

  return {
    id,
    dex,
    tokenA,
    tokenB,
    tokenPair: `${tokenA}/${tokenB}`,
    priceA: jitter(priceA, 0.003) * slipFactor,
    priceB: jitter(priceB, 0.002),
    liquidity: jitter(baseLiquidity, 0.01),
    volume24h: jitter(baseVolume, 0.03),
    fee: DEX_FEES[dex] ?? 0.25,
    lastUpdate: new Date().toISOString(),
    tvl: jitter(baseTvl, 0.01),
    spread: spread > 0.001 ? spread : null,
  };
}

export async function refreshPools(): Promise<void> {
  const now = Date.now();
  if (now - lastRefresh < 5000) return;
  lastRefresh = now;

  const prices = getAllTokenPrices();
  if (prices.size === 0) return;

  let updated = 0;
  for (const dex of DEXES) {
    for (const [tokenA, tokenB] of PAIRS) {
      const pool = generatePool(dex, tokenA, tokenB, prices);
      poolCache.set(pool.id, pool);
      updated++;
    }
  }
  logger.debug({ count: updated }, "Pools refreshed");
}

export function getPools(dex?: string, token?: string, limit?: number): PoolData[] {
  let pools = Array.from(poolCache.values()).sort((a, b) => b.tvl - a.tvl);
  if (dex) pools = pools.filter(p => p.dex.toLowerCase() === dex.toLowerCase());
  if (token) pools = pools.filter(p => p.tokenA.toLowerCase() === token.toLowerCase() || p.tokenB.toLowerCase() === token.toLowerCase());
  if (limit) pools = pools.slice(0, limit);
  return pools;
}

export function getPoolsForPair(tokenA: string, tokenB: string): PoolData[] {
  return Array.from(poolCache.values()).filter(
    p => (p.tokenA === tokenA && p.tokenB === tokenB) || (p.tokenA === tokenB && p.tokenB === tokenA)
  );
}

export function getPoolCache(): Map<string, PoolData> {
  return poolCache;
}
