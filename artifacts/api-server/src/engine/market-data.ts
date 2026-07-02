/**
 * Real-time market data from public Solana APIs.
 * - Jupiter Price API  → live token prices (no key needed)
 * - DexScreener API   → real DEX pool data, cross-DEX prices, volume, price changes
 * - Jupiter Quote API → real routing quotes for actual spread detection
 */
import { logger } from "../lib/logger";

// ─── Token registry ───────────────────────────────────────────────────────────
export const TOKEN_MINTS: Record<string, string> = {
  SOL:    "So11111111111111111111111111111111111111112",
  USDC:   "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  USDT:   "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
  BONK:   "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  JUP:    "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  WIF:    "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  RAY:    "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
  ORCA:   "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE",
  mSOL:   "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So",
  PYTH:   "HZ1JovNiVvGrG6esgvU8GpUk88mcdbe7xqakWkaoFMLH",
  JTO:    "jtojtomepa8b1MbbNDrVKmReMeCEtP7bCTRX9ySe1fo",
  JITO:   "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn",
  POPCAT: "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
  MEW:    "MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5",
  MNGO:   "MangoCzJ36AjZyKwVj3VnYU4GTonjfVEnJmvvWaxLac",
  SAMO:   "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
};

export const MINT_TO_SYMBOL = Object.fromEntries(
  Object.entries(TOKEN_MINTS).map(([sym, mint]) => [mint, sym])
);

export const FALLBACK_PRICES: Record<string, number> = {
  SOL: 160, USDC: 1.0, USDT: 1.0, BONK: 0.0000225, JUP: 0.58,
  WIF: 2.8, RAY: 2.85, ORCA: 2.42, mSOL: 166, PYTH: 0.38,
  JTO: 2.4, JITO: 170, POPCAT: 0.55, MEW: 0.008, MNGO: 0.012, SAMO: 0.015,
};

// ─── Types ────────────────────────────────────────────────────────────────────
export interface DexScreenerPair {
  chainId: string;
  dexId: string;
  pairAddress: string;
  baseToken: { address: string; name: string; symbol: string };
  quoteToken: { address: string; name: string; symbol: string };
  priceNative: string;
  priceUsd: string;
  txns: {
    m5:  { buys: number; sells: number };
    h1:  { buys: number; sells: number };
    h24: { buys: number; sells: number };
  };
  volume:      { h24: number; h6: number; h1: number; m5: number };
  priceChange: { m5: number; h1: number; h6: number; h24: number };
  liquidity:   { usd: number; base: number; quote: number };
  fdv: number;
  pairCreatedAt?: number;
}

export interface JupiterQuote {
  inAmount: string;
  outAmount: string;
  priceImpactPct: number;
  routePlan: Array<{ swapInfo: { ammKey: string; label?: string } }>;
}

// ─── State ────────────────────────────────────────────────────────────────────
let jupiterPrices: Record<string, number> = { ...FALLBACK_PRICES };
let dexPairsByToken: Map<string, DexScreenerPair[]> = new Map();
let lastJupFetch = 0;
let lastDexFetch = 0;
let dataFetchErrors = 0;

// ─── Price from CoinGecko (fallback when DexScreener unavailable) ─────────────
async function fetchCoinGeckoPrices(): Promise<void> {
  const now = Date.now();
  if (now - lastJupFetch < 30_000) return;
  lastJupFetch = now;

  try {
    const ids = "solana,bonk,jupiter-exchange-solana,dogwifcoin,raydium,orca,msol,pyth-network";
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
      { signal: AbortSignal.timeout(6000), headers: { "Accept": "application/json" } },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json() as Record<string, { usd: number; usd_24h_change?: number }>;

    const mapping: Record<string, string> = {
      solana: "SOL",
      bonk: "BONK",
      "jupiter-exchange-solana": "JUP",
      dogwifcoin: "WIF",
      raydium: "RAY",
      orca: "ORCA",
      msol: "mSOL",
      "pyth-network": "PYTH",
    };
    let updated = 0;
    for (const [cgId, sym] of Object.entries(mapping)) {
      const entry = data[cgId];
      if (entry?.usd && entry.usd > 0) {
        jupiterPrices[sym] = entry.usd;
        updated++;
      }
    }
    jupiterPrices["USDC"] = 1.0;
    jupiterPrices["USDT"] = 1.0;
    dataFetchErrors = Math.max(0, dataFetchErrors - 1);
    logger.info({ updated, source: "coingecko" }, "Prices refreshed from CoinGecko");
  } catch (err) {
    dataFetchErrors++;
    logger.warn({ err, source: "coingecko" }, "CoinGecko price fetch failed, using cached/fallback");
    for (const [sym, price] of Object.entries(FALLBACK_PRICES)) {
      if (!jupiterPrices[sym]) jupiterPrices[sym] = price;
    }
  }
}

// Extract prices from DexScreener pairs (primary source — works in sandbox)
function extractPricesFromDexScreener(pairs: DexScreenerPair[]): void {
  const seen = new Set<string>();
  // Sort by liquidity so we take the most liquid pair's price per token
  const sorted = [...pairs].sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
  for (const pair of sorted) {
    const sym = pair.baseToken.symbol;
    if (seen.has(sym)) continue;
    const price = parseFloat(pair.priceUsd ?? "0");
    if (price > 0 && (pair.liquidity?.usd ?? 0) > 10_000) {
      jupiterPrices[sym] = price;
      seen.add(sym);
    }
  }
  jupiterPrices["USDC"] = 1.0;
  jupiterPrices["USDT"] = 1.0;
}

// ─── DexScreener Pool API ─────────────────────────────────────────────────────
// Returns real DEX pool data: cross-DEX prices, liquidity, volume, price change
async function fetchDexScreener(): Promise<void> {
  const now = Date.now();
  if (now - lastDexFetch < 15_000) return;
  lastDexFetch = now;

  // Split into two batches to stay within URL length limits
  const batch1 = [
    TOKEN_MINTS.SOL, TOKEN_MINTS.BONK, TOKEN_MINTS.JUP,
    TOKEN_MINTS.WIF, TOKEN_MINTS.RAY, TOKEN_MINTS.ORCA, TOKEN_MINTS.PYTH,
  ].join(",");
  const batch2 = [
    TOKEN_MINTS.mSOL, TOKEN_MINTS.JTO, TOKEN_MINTS.JITO,
    TOKEN_MINTS.POPCAT, TOKEN_MINTS.MEW, TOKEN_MINTS.MNGO, TOKEN_MINTS.SAMO,
  ].join(",");

  async function fetchBatch(mintBatch: string): Promise<DexScreenerPair[]> {
    try {
      const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${mintBatch}`, {
        signal: AbortSignal.timeout(8000),
        headers: { "Accept": "application/json" },
      });
      if (!res.ok) return [];
      const json = await res.json() as { pairs: DexScreenerPair[] };
      return (json.pairs ?? []).filter(p => p.chainId === "solana");
    } catch {
      return [];
    }
  }

  try {
    const [p1, p2] = await Promise.all([fetchBatch(batch1), fetchBatch(batch2)]);
    const pairs = [...p1, ...p2];

    if (pairs.length === 0) {
      dataFetchErrors++;
      logger.warn({ source: "dexscreener" }, "DexScreener returned 0 pairs");
      return;
    }

    // Group by base token symbol
    const grouped = new Map<string, DexScreenerPair[]>();
    for (const pair of pairs) {
      const sym = pair.baseToken.symbol;
      if (!grouped.has(sym)) grouped.set(sym, []);
      grouped.get(sym)!.push(pair);
    }

    // Sort each group by liquidity descending (best quality first)
    for (const [sym, arr] of grouped) {
      grouped.set(sym, arr.sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)));
    }

    dexPairsByToken = grouped;

    // Primary price source: extract from DexScreener (always available)
    extractPricesFromDexScreener(pairs);

    dataFetchErrors = Math.max(0, dataFetchErrors - 1);
    logger.info({ tokenCount: grouped.size, pairCount: pairs.length, source: "dexscreener" }, "Pool data refreshed");
  } catch (err) {
    dataFetchErrors++;
    logger.warn({ err, source: "dexscreener" }, "DexScreener fetch failed");
  }
}

// ─── Jupiter Quote API ────────────────────────────────────────────────────────
// Returns real routing quote — used for Jupiter Route Optimizer scanner
export async function fetchJupiterQuote(
  inputMint: string,
  outputMint: string,
  amountLamports: number,
): Promise<JupiterQuote | null> {
  try {
    const url = `https://quote-api.jup.ag/v6/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amountLamports}&slippageBps=50`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { "Accept": "application/json" },
    });
    if (!res.ok) return null;
    return await res.json() as JupiterQuote;
  } catch {
    return null;
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────
export async function refreshMarketData(): Promise<void> {
  // DexScreener is primary (works in sandbox), CoinGecko is secondary for broader coverage
  await Promise.all([fetchDexScreener(), fetchCoinGeckoPrices()]);
}

export function getLivePrice(symbol: string): number {
  return jupiterPrices[symbol] ?? FALLBACK_PRICES[symbol] ?? 1;
}

export function getAllLivePrices(): Record<string, number> {
  return { ...jupiterPrices };
}

/** All DexScreener pairs for a given base token symbol */
export function getDexPairsForToken(symbol: string): DexScreenerPair[] {
  return dexPairsByToken.get(symbol) ?? [];
}

/** All pairs across all tokens */
export function getAllDexPairs(): DexScreenerPair[] {
  const out: DexScreenerPair[] = [];
  for (const pairs of dexPairsByToken.values()) out.push(...pairs);
  return out;
}

/**
 * Cross-DEX price map for a pair, e.g. "SOL/USDC" →
 * { raydium: 155.10, orca: 155.45, meteora: 155.20 }
 */
export function getCrossDexPrices(baseSymbol: string, quoteSymbol: string): Record<string, number> {
  const result: Record<string, number> = {};
  for (const pair of getDexPairsForToken(baseSymbol)) {
    const qSym = pair.quoteToken.symbol.toUpperCase();
    if (qSym === quoteSymbol.toUpperCase() && pair.priceUsd) {
      const price = parseFloat(pair.priceUsd);
      if (price > 0) result[pair.dexId] = price;
    }
  }
  return result;
}

export function getDataHealth(): { errors: number; jupiterAge: number; dexAge: number } {
  return {
    errors: dataFetchErrors,
    jupiterAge: Date.now() - lastJupFetch,
    dexAge: Date.now() - lastDexFetch,
  };
}
