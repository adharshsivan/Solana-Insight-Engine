import { logger } from "../lib/logger";
import { refreshTokens } from "./tokens";
import { refreshPools } from "./pools";
import { runScanners } from "./scanners";
import { initWallet, executePaperTrade } from "./paper-wallet";

let started = false;

export async function startEngine(): Promise<void> {
  if (started) return;
  started = true;

  await initWallet();

  // Initial data load
  await refreshTokens();
  await refreshPools();

  // Token prices: every 30s
  setInterval(async () => {
    try { await refreshTokens(); } catch (err) { logger.error({ err }, "Token refresh failed"); }
  }, 30_000);

  // Pool state: every 5s
  setInterval(async () => {
    try { await refreshPools(); } catch (err) { logger.error({ err }, "Pool refresh failed"); }
  }, 5_000);

  // Scanners: every 3s
  setInterval(() => {
    try { runScanners(); } catch (err) { logger.error({ err }, "Scanner run failed"); }
  }, 3_000);

  // Paper trading: every 8s
  setInterval(async () => {
    try { await executePaperTrade(); } catch (err) { logger.error({ err }, "Paper trade failed"); }
  }, 8_000);

  logger.info("Research engine started");
}
