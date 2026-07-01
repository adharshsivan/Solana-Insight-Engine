export interface SimulationResult {
  inputAmount: number;
  expectedOutput: number;
  slippage: number;
  priorityFee: number;
  rpcDelayMs: number;
  networkLatencyMs: number;
  successProbability: number;
  mevCompetitionProbability: number;
  expectedConfirmationSlot: number;
  estimatedPnl: number;
  failureReasons: string[];
}

export function simulate(
  inputAmount: number,
  spreadPct: number,
  confidence: number,
  competition: string,
): SimulationResult {
  const rpcDelayMs = 40 + Math.random() * 80;
  const networkLatencyMs = 20 + Math.random() * 60;
  const slippage = 0.05 + Math.random() * 0.25;
  const priorityFee = competition === "extreme" ? 0.25 : competition === "high" ? 0.15 : competition === "medium" ? 0.08 : 0.03;
  const gasCost = 0.000005;

  const mevProbability = competition === "extreme" ? 0.78 : competition === "high" ? 0.52 : competition === "medium" ? 0.28 : 0.10;

  const timePenalty = (rpcDelayMs + networkLatencyMs) / 1000 * 0.02;
  const effectiveSpread = spreadPct / 100 - slippage / 100 - priorityFee / 100 - gasCost - timePenalty;
  const expectedOutput = inputAmount * (1 + Math.max(0, effectiveSpread));
  const estimatedPnl = expectedOutput - inputAmount - inputAmount * (priorityFee / 100);

  const partialFillRisk = confidence < 80 ? 0.15 : 0.05;
  const txFailRisk = 0.03;
  const successProbability = Math.max(0.05, (1 - mevProbability * 0.4) * (1 - partialFillRisk) * (1 - txFailRisk) * (confidence / 100));

  const failureReasons: string[] = [];
  if (mevProbability > 0.5) failureReasons.push("High MEV competition probability");
  if (slippage > 0.15) failureReasons.push("Slippage may exceed expected spread");
  if (rpcDelayMs + networkLatencyMs > 100) failureReasons.push("Network latency may erode opportunity window");
  if (effectiveSpread < 0.001) failureReasons.push("Net spread too thin after fees");

  return {
    inputAmount,
    expectedOutput,
    slippage,
    priorityFee,
    rpcDelayMs,
    networkLatencyMs,
    successProbability,
    mevCompetitionProbability: mevProbability,
    expectedConfirmationSlot: Math.floor(Math.random() * 3) + 1,
    estimatedPnl,
    failureReasons,
  };
}
