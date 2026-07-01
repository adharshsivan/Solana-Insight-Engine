import { logger } from "../lib/logger";
import { refreshMarketData } from "./market-data";
import { refreshTokens } from "./tokens";
import { refreshPools } from "./pools";
import { runScanners } from "./scanners";
import { initWallet, executePaperTrade } from "./paper-wallet";

let started = false;

export async function startEngine(): Promise<void> {
  if (started) return;
  started = true;

  await initWallet();

  // Initial data load — market data first, then enrich
  await refreshMarketData();
  refreshTokens();
  refreshPools();

  // Market data (Jupiter + DexScreener): every 10s
  setInterval(async () => {
    try { await refreshMarketData(); } catch (err) { logger.error({ err }, "Market data refresh failed"); }
  }, 10_000);

  // Token scoring: every 12s
  setInterval(() => {
    try { refreshTokens(); } catch (err) { logger.error({ err }, "Token refresh failed"); }
  }, 12_000);

  // Pool state: every 8s
  setInterval(() => {
    try { refreshPools(); } catch (err) { logger.error({ err }, "Pool refresh failed"); }
  }, 8_000);

  // Scanners: every 2.5s (aggressive sniper cadence)
  setInterval(() => {
    try { runScanners(); } catch (err) { logger.error({ err }, "Scanner run failed"); }
  }, 2_500);

  // Paper trading: every 4s
  setInterval(async () => {
    try { await executePaperTrade(); } catch (err) { logger.error({ err }, "Paper trade failed"); }
  }, 4_000);

  logger.info("Research engine started — real market data mode active");
}
