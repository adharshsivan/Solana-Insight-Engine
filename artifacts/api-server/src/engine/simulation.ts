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

// All percentage inputs are decimal fractions (0.005 = 0.5%)
export function simulate(
  inputAmount: number,
  spreadPct: number,
  confidence: number,
  competition: string,
): SimulationResult {
  const rpcDelayMs      = 40 + Math.random() * 80;
  const networkLatencyMs = 20 + Math.random() * 60;

  // Realistic slippage and fees as decimals
  const slippage    = 0.0003 + Math.random() * 0.0015;
  const priorityFee = competition === "extreme" ? 0.0015
    : competition === "high"    ? 0.0008
    : competition === "medium"  ? 0.0004
    : 0.0002;

  const mevProbability = competition === "extreme" ? 0.72
    : competition === "high"    ? 0.48
    : competition === "medium"  ? 0.25
    : 0.08;

  const timePenalty    = (rpcDelayMs + networkLatencyMs) / 1_000_000; // negligible
  const effectiveSpread = Math.max(0, spreadPct - slippage - priorityFee - timePenalty);

  const expectedOutput  = inputAmount * (1 + effectiveSpread);
  const estimatedPnl    = expectedOutput - inputAmount - inputAmount * priorityFee;

  const partialFillRisk = confidence < 70 ? 0.12 : 0.04;
  const txFailRisk      = 0.03;
  const successProbability = Math.max(0.05,
    (1 - mevProbability * 0.45) * (1 - partialFillRisk) * (1 - txFailRisk) * (confidence / 100)
  );

  const failureReasons: string[] = [];
  if (mevProbability > 0.5)   failureReasons.push("High MEV competition probability");
  if (slippage > spreadPct * 0.5) failureReasons.push("Slippage may consume most of the spread");
  if (rpcDelayMs + networkLatencyMs > 120) failureReasons.push("Network latency may erode opportunity window");
  if (effectiveSpread < 0.0001) failureReasons.push("Net spread too thin after fees");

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
