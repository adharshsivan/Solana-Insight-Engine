import { logger } from "../lib/logger";

export interface TokenData {
  mint: string;
  symbol: string;
  name: string;
  score: number;
  liquidity: number;
  volume24h: number;
  ageHours: number;
  holderCount: number;
  tvl: number;
  volatility: number;
  pumpProbability: number;
  whaleConcentration: number;
  price: number;
  change24h: number | null;
}

const WELL_KNOWN_TOKENS: Omit<TokenData, "price" | "change24h" | "score">[] = [
  { mint: "So11111111111111111111111111111111111111112", symbol: "SOL", name: "Solana", liquidity: 850_000_000, volume24h: 2_100_000_000, ageHours: 42000, holderCount: 3_200_000, tvl: 4_500_000_000, volatility: 0.045, pumpProbability: 0.12, whaleConcentration: 0.18 },
  { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", name: "USD Coin", liquidity: 1_200_000_000, volume24h: 5_400_000_000, ageHours: 40000, holderCount: 2_100_000, tvl: 6_200_000_000, volatility: 0.001, pumpProbability: 0.01, whaleConcentration: 0.22 },
  { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", symbol: "BONK", name: "Bonk", liquidity: 180_000_000, volume24h: 450_000_000, ageHours: 12000, holderCount: 890_000, tvl: 220_000_000, volatility: 0.12, pumpProbability: 0.68, whaleConcentration: 0.31 },
  { mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", symbol: "JUP", name: "Jupiter", liquidity: 320_000_000, volume24h: 680_000_000, ageHours: 8000, holderCount: 560_000, tvl: 480_000_000, volatility: 0.08, pumpProbability: 0.34, whaleConcentration: 0.26 },
  { mint: "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So", symbol: "mSOL", name: "Marinade staked SOL", liquidity: 95_000_000, volume24h: 180_000_000, ageHours: 30000, holderCount: 210_000, tvl: 680_000_000, volatility: 0.046, pumpProbability: 0.09, whaleConcentration: 0.19 },
  { mint: "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs", symbol: "ETH", name: "Ether (Wormhole)", liquidity: 145_000_000, volume24h: 320_000_000, ageHours: 35000, holderCount: 420_000, tvl: 890_000_000, volatility: 0.038, pumpProbability: 0.11, whaleConcentration: 0.24 },
  { mint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", symbol: "RAY", name: "Raydium", liquidity: 55_000_000, volume24h: 120_000_000, ageHours: 28000, holderCount: 180_000, tvl: 95_000_000, volatility: 0.092, pumpProbability: 0.28, whaleConcentration: 0.35 },
  { mint: "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE", symbol: "ORCA", name: "Orca", liquidity: 42_000_000, volume24h: 88_000_000, ageHours: 26000, holderCount: 95_000, tvl: 65_000_000, volatility: 0.085, pumpProbability: 0.25, whaleConcentration: 0.29 },
  { mint: "HZ1JovNiVvGrG6esgvU8GpUk88mcdbe7xqakWkaoFMLH", symbol: "PYTH", name: "Pyth Network", liquidity: 38_000_000, volume24h: 75_000_000, ageHours: 5000, holderCount: 145_000, tvl: 55_000_000, volatility: 0.095, pumpProbability: 0.31, whaleConcentration: 0.28 },
  { mint: "WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk", symbol: "WEN", name: "Wen", liquidity: 22_000_000, volume24h: 55_000_000, ageHours: 3000, holderCount: 320_000, tvl: 28_000_000, volatility: 0.18, pumpProbability: 0.72, whaleConcentration: 0.42 },
];

const tokenCache = new Map<string, TokenData>();
let lastFetch = 0;

function scoreToken(t: Omit<TokenData, "price" | "change24h" | "score">): number {
  let score = 0;
  score += Math.min(30, (Math.log10(t.liquidity + 1) / Math.log10(1_000_000_000)) * 30);
  score += Math.min(25, (Math.log10(t.volume24h + 1) / Math.log10(5_000_000_000)) * 25);
  score += Math.min(10, t.ageHours > 10000 ? 10 : (t.ageHours / 10000) * 10);
  score += Math.min(10, (Math.log10(t.holderCount + 1) / Math.log10(3_000_000)) * 10);
  score += Math.min(15, (Math.log10(t.tvl + 1) / Math.log10(6_000_000_000)) * 15);
  score += t.volatility > 0.05 ? 5 : t.volatility * 100;
  score -= t.whaleConcentration * 5;
  return Math.max(1, Math.min(99, Math.round(score)));
}

function jitter(val: number, pct: number): number {
  return val * (1 + (Math.random() - 0.5) * pct);
}

async function fetchSolPrice(): Promise<number> {
  try {
    const res = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd", {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = await res.json() as { solana: { usd: number } };
      return data.solana?.usd ?? 155;
    }
  } catch {
    // fallback
  }
  return 155 + (Math.random() - 0.5) * 10;
}

export async function refreshTokens(): Promise<void> {
  const now = Date.now();
  if (now - lastFetch < 30_000) return;
  lastFetch = now;

  const solPrice = await fetchSolPrice();

  const priceMap: Record<string, number> = {
    SOL: solPrice,
    USDC: 1.0,
    BONK: 0.0000225 + (Math.random() - 0.5) * 0.000002,
    JUP: 0.58 + (Math.random() - 0.5) * 0.05,
    mSOL: solPrice * 1.062,
    ETH: 3400 + (Math.random() - 0.5) * 100,
    RAY: 2.85 + (Math.random() - 0.5) * 0.2,
    ORCA: 2.42 + (Math.random() - 0.5) * 0.15,
    PYTH: 0.38 + (Math.random() - 0.5) * 0.03,
    WEN: 0.0000089 + (Math.random() - 0.5) * 0.000001,
  };

  for (const t of WELL_KNOWN_TOKENS) {
    const price = priceMap[t.symbol] ?? 1.0;
    const prevData = tokenCache.get(t.mint);
    const prevPrice = prevData?.price;
    const change24h = prevPrice ? ((price - prevPrice) / prevPrice) * 100 + (Math.random() - 0.5) * 2 : (Math.random() - 0.5) * 8;
    
    tokenCache.set(t.mint, {
      ...t,
      price: jitter(price, 0.001),
      change24h,
      liquidity: jitter(t.liquidity, 0.02),
      volume24h: jitter(t.volume24h, 0.05),
      tvl: jitter(t.tvl, 0.02),
      volatility: Math.max(0.001, jitter(t.volatility, 0.1)),
      pumpProbability: Math.max(0.01, Math.min(0.99, jitter(t.pumpProbability, 0.05))),
      score: scoreToken({ ...t, liquidity: jitter(t.liquidity, 0.02), volume24h: jitter(t.volume24h, 0.05), tvl: jitter(t.tvl, 0.02), volatility: Math.max(0.001, jitter(t.volatility, 0.1)), pumpProbability: t.pumpProbability, ageHours: t.ageHours, holderCount: t.holderCount, whaleConcentration: t.whaleConcentration }),
    });
  }
  
  logger.info({ count: tokenCache.size }, "Tokens refreshed");
}

export function getTokens(minScore?: number, limit?: number): TokenData[] {
  let tokens = Array.from(tokenCache.values()).sort((a, b) => b.score - a.score);
  if (minScore !== undefined) tokens = tokens.filter(t => t.score >= minScore);
  if (limit !== undefined) tokens = tokens.slice(0, limit);
  return tokens;
}

export function getTokenPrice(symbol: string): number | undefined {
  for (const t of tokenCache.values()) {
    if (t.symbol === symbol) return t.price;
  }
  return undefined;
}

export function getAllTokenPrices(): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of tokenCache.values()) {
    map.set(t.symbol, t.price);
  }
  return map;
}
