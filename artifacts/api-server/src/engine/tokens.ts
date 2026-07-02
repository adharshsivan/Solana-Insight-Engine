/**
 * Token data layer — real prices from Jupiter, market metrics from DexScreener.
 */
import { logger } from "../lib/logger";
import { getLivePrice, getDexPairsForToken } from "./market-data";

export interface TokenData {
  mint: string;
  symbol: string;
  name: string;
  score: number;
  liquidity: number;
  volume24h: number;
  volume1h: number;
  ageHours: number;
  holderCount: number;
  tvl: number;
  volatility: number;
  pumpProbability: number;
  whaleConcentration: number;
  price: number;
  change5m: number;
  change1h: number;
  change24h: number;
  buys5m: number;
  sells5m: number;
  dataSource: "live" | "fallback";
}

const TOKEN_META: Omit<TokenData, "score" | "price" | "change5m" | "change1h" | "change24h" | "liquidity" | "volume24h" | "volume1h" | "buys5m" | "sells5m" | "dataSource">[] = [
  { mint: "So11111111111111111111111111111111111111112",   symbol: "SOL",  name: "Solana",              ageHours: 42000, holderCount: 3_200_000, tvl: 4_500_000_000, volatility: 0.045, pumpProbability: 0.12, whaleConcentration: 0.18 },
  { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", name: "USD Coin",            ageHours: 40000, holderCount: 2_100_000, tvl: 6_200_000_000, volatility: 0.001, pumpProbability: 0.01, whaleConcentration: 0.22 },
  { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", symbol: "BONK", name: "Bonk",               ageHours: 12000, holderCount: 890_000,   tvl: 220_000_000,   volatility: 0.12,  pumpProbability: 0.68, whaleConcentration: 0.31 },
  { mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",  symbol: "JUP",  name: "Jupiter",            ageHours: 8000,  holderCount: 560_000,   tvl: 480_000_000,   volatility: 0.08,  pumpProbability: 0.34, whaleConcentration: 0.26 },
  { mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", symbol: "WIF",  name: "dogwifhat",          ageHours: 6000,  holderCount: 420_000,   tvl: 310_000_000,   volatility: 0.15,  pumpProbability: 0.62, whaleConcentration: 0.28 },
  { mint: "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So",  symbol: "mSOL", name: "Marinade SOL",       ageHours: 30000, holderCount: 210_000,   tvl: 680_000_000,   volatility: 0.046, pumpProbability: 0.09, whaleConcentration: 0.19 },
  { mint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",  symbol: "RAY",  name: "Raydium",            ageHours: 28000, holderCount: 180_000,   tvl: 95_000_000,    volatility: 0.092, pumpProbability: 0.28, whaleConcentration: 0.35 },
  { mint: "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE",  symbol: "ORCA", name: "Orca",               ageHours: 26000, holderCount: 95_000,    tvl: 65_000_000,    volatility: 0.085, pumpProbability: 0.25, whaleConcentration: 0.29 },
  { mint: "HZ1JovNiVvGrG6esgvU8GpUk88mcdbe7xqakWkaoFMLH", symbol: "PYTH", name: "Pyth Network",       ageHours: 5000,  holderCount: 145_000,   tvl: 55_000_000,    volatility: 0.095, pumpProbability: 0.31, whaleConcentration: 0.28 },
  { mint: "WENWENvqqNya429ubCdR81ZmD69brwQaaBYY6p3LCpk",   symbol: "WEN",    name: "Wen",                 ageHours: 3000,  holderCount: 320_000,   tvl: 28_000_000,    volatility: 0.18,  pumpProbability: 0.72, whaleConcentration: 0.42 },
  { mint: "jtojtomepa8b1MbbNDrVKmReMeCEtP7bCTRX9ySe1fo",  symbol: "JTO",    name: "Jito",                ageHours: 7000,  holderCount: 230_000,   tvl: 180_000_000,   volatility: 0.10,  pumpProbability: 0.38, whaleConcentration: 0.25 },
  { mint: "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn", symbol: "JITO",   name: "Jito Staked SOL",     ageHours: 9000,  holderCount: 85_000,    tvl: 520_000_000,   volatility: 0.047, pumpProbability: 0.10, whaleConcentration: 0.20 },
  { mint: "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr", symbol: "POPCAT", name: "Popcat",              ageHours: 4500,  holderCount: 190_000,   tvl: 95_000_000,    volatility: 0.20,  pumpProbability: 0.75, whaleConcentration: 0.35 },
  { mint: "MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5",  symbol: "MEW",    name: "cat in a dogs world", ageHours: 2500,  holderCount: 280_000,   tvl: 45_000_000,    volatility: 0.25,  pumpProbability: 0.78, whaleConcentration: 0.38 },
  { mint: "MangoCzJ36AjZyKwVj3VnYU4GTonjfVEnJmvvWaxLac",  symbol: "MNGO",   name: "Mango",               ageHours: 20000, holderCount: 60_000,    tvl: 12_000_000,    volatility: 0.13,  pumpProbability: 0.22, whaleConcentration: 0.40 },
  { mint: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", symbol: "SAMO",   name: "Samoyedcoin",         ageHours: 15000, holderCount: 72_000,    tvl: 8_000_000,     volatility: 0.17,  pumpProbability: 0.48, whaleConcentration: 0.33 },
];

const tokenCache = new Map<string, TokenData>();

function scoreToken(t: TokenData): number {
  let score = 0;
  score += Math.min(30, (Math.log10(t.liquidity + 1) / Math.log10(1_000_000_000)) * 30);
  score += Math.min(25, (Math.log10(t.volume24h + 1) / Math.log10(5_000_000_000)) * 25);
  score += Math.min(10, t.ageHours > 10000 ? 10 : (t.ageHours / 10000) * 10);
  score += Math.min(10, (Math.log10((t.holderCount || 1) + 1) / Math.log10(3_000_000)) * 10);
  score += Math.min(15, (Math.log10(t.tvl + 1) / Math.log10(6_000_000_000)) * 15);
  score += t.volatility > 0.05 ? 5 : t.volatility * 100;
  // Reward recent momentum
  if (t.change5m > 3) score += 8;
  if (t.change5m < -3) score += 4; // dip = opportunity
  score -= t.whaleConcentration * 5;
  return Math.max(1, Math.min(99, Math.round(score)));
}

export function refreshTokens(): void {
  for (const meta of TOKEN_META) {
    const price = getLivePrice(meta.symbol);
    const pairs = getDexPairsForToken(meta.symbol);

    // Aggregate metrics across all DEX pairs for this token
    let liquidity = 0;
    let volume24h = 0;
    let volume1h = 0;
    let buys5m = 0;
    let sells5m = 0;
    let change5m = 0;
    let change1h = 0;
    let change24h = 0;
    let dataSource: "live" | "fallback" = "fallback";

    if (pairs.length > 0) {
      dataSource = "live";
      // Use the best (highest-liquidity) pair's price change as reference
      const ref = pairs[0];
      change5m  = ref.priceChange?.m5  ?? 0;
      change1h  = ref.priceChange?.h1  ?? 0;
      change24h = ref.priceChange?.h24 ?? 0;

      // Sum across all pairs for total liquidity / volume
      for (const p of pairs) {
        liquidity += p.liquidity?.usd ?? 0;
        volume24h += p.volume?.h24 ?? 0;
        volume1h  += p.volume?.h1  ?? 0;
        buys5m    += p.txns?.m5?.buys  ?? 0;
        sells5m   += p.txns?.m5?.sells ?? 0;
      }
    } else {
      // Fallback to stored meta + small jitter
      const prev = tokenCache.get(meta.mint);
      liquidity = prev?.liquidity ?? meta.tvl * 0.3;
      volume24h = prev?.volume24h ?? meta.tvl * 0.1;
      volume1h  = volume24h / 24;
      change5m  = (Math.random() - 0.5) * 2;
      change1h  = (Math.random() - 0.5) * 5;
      change24h = prev?.change24h ?? (Math.random() - 0.5) * 10;
    }

    const token: TokenData = {
      ...meta,
      price,
      liquidity,
      volume24h,
      volume1h,
      buys5m,
      sells5m,
      change5m,
      change1h,
      change24h,
      dataSource,
      score: 0,
    };
    token.score = scoreToken(token);
    tokenCache.set(meta.mint, token);
  }

  logger.info({ count: tokenCache.size }, "Tokens refreshed");
}

export function getTokens(minScore?: number, limit?: number): TokenData[] {
  let tokens = Array.from(tokenCache.values()).sort((a, b) => b.score - a.score);
  if (minScore !== undefined) tokens = tokens.filter(t => t.score >= minScore);
  if (limit !== undefined) tokens = tokens.slice(0, limit);
  return tokens;
}

export function getTokenBySymbol(symbol: string): TokenData | undefined {
  for (const t of tokenCache.values()) {
    if (t.symbol === symbol) return t;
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
