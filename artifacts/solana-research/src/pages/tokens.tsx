import { useListTokens, getListTokensQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useRef, useEffect, useState } from "react";

function FlashValue({ value, format, className }: { value: number; format: (v: number) => React.ReactNode; className?: string }) {
  const prev = useRef(value);
  const [cls, setCls] = useState("");

  useEffect(() => {
    if (value !== prev.current) {
      setCls(value > prev.current ? "flash-up" : "flash-down");
      prev.current = value;
      const t = setTimeout(() => setCls(""), 700);
      return () => clearTimeout(t);
    }
  }, [value]);

  return <span className={cn("rounded px-0.5", cls, className)}>{format(value)}</span>;
}

function ScoreBar({ score }: { score: number }) {
  const color = score > 80 ? "bg-green-500" : score > 50 ? "bg-yellow-500" : "bg-blue-500";
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-14 h-1.5 bg-muted rounded-full overflow-hidden shrink-0">
        <div className={cn("h-full rounded-full", color)} style={{ width: `${score}%` }} />
      </div>
      <span className="font-mono text-xs tabular-nums">{score}</span>
    </div>
  );
}

const COL = "grid-cols-[160px_130px_110px_68px_68px_72px_116px_100px_96px]";

const HDRS = ["TOKEN","SCORE","PRICE","5M","1H","24H","BUYS/SELLS","LIQUIDITY","VOL 24H"];
const ALIGNS = ["text-left","text-left","text-right","text-right","text-right","text-right","text-right","text-right","text-right"];

export default function Tokens() {
  const { data: tokens, isLoading } = useListTokens(
    { limit: 50 },
    { query: { refetchInterval: 2000, queryKey: getListTokensQueryKey({ limit: 50 }) } }
  );

  const fmtPrice = (p: number) => {
    if (p >= 1000) return `$${p.toFixed(2)}`;
    if (p >= 1) return `$${p.toFixed(3)}`;
    if (p >= 0.01) return `$${p.toFixed(4)}`;
    if (p >= 0.0001) return `$${p.toFixed(6)}`;
    return `$${p.toExponential(2)}`;
  };

  const fmtUsd = (n: number) =>
    n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` :
    n >= 1_000 ? `$${(n / 1_000).toFixed(0)}k` : `$${n.toFixed(0)}`;

  const fmtPct = (n: number) => (
    <span className={n >= 0 ? "text-green-400" : "text-red-400"}>
      {n >= 0 ? "+" : ""}{n.toFixed(2)}%
    </span>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tokens</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">LIVE_PRICE_LEADERBOARD</p>
      </div>

      <div className="border border-border rounded-md bg-card overflow-x-auto">
        {/* Header */}
        <div className={cn("grid min-w-[920px] bg-muted/50 border-b border-border", COL)}>
          {HDRS.map((h, i) => (
            <div key={h} className={cn("h-10 px-2 flex items-center font-mono text-xs text-muted-foreground font-medium", ALIGNS[i])}>
              {h}
            </div>
          ))}
        </div>

        {/* Rows */}
        <div className="min-w-[920px]">
          {isLoading ? (
            Array.from({ length: 15 }).map((_, i) => (
              <div key={i} className={cn("grid border-b border-border last:border-0", COL)}>
                {Array.from({ length: 9 }).map((_, j) => (
                  <div key={j} className="p-2 flex items-center"><Skeleton className="h-4 w-14" /></div>
                ))}
              </div>
            ))
          ) : (
            tokens?.map((token) => (
              <div key={token.mint} className={cn("grid border-b border-border last:border-0 hover:bg-accent/50 transition-colors", COL)}>
                {/* TOKEN */}
                <div className="p-2 flex flex-col justify-center">
                  <span className="font-mono font-bold text-sm leading-none">{token.symbol}</span>
                  <span className="text-[10px] text-muted-foreground font-mono mt-0.5 leading-none truncate">{token.name}</span>
                </div>
                {/* SCORE */}
                <div className="p-2 flex items-center">
                  <ScoreBar score={token.score} />
                </div>
                {/* PRICE */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  <FlashValue value={token.price} format={fmtPrice} />
                </div>
                {/* 5M */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  <FlashValue value={token.change5m ?? 0} format={(v) => fmtPct(v)} />
                </div>
                {/* 1H */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  {fmtPct(token.change1h ?? 0)}
                </div>
                {/* 24H */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  {fmtPct(token.change24h ?? 0)}
                </div>
                {/* BUYS/SELLS */}
                <div className="p-2 flex items-center justify-end font-mono text-xs gap-0.5">
                  <span className="text-green-400">{token.buys5m ?? 0}B</span>
                  <span className="text-muted-foreground">/</span>
                  <span className="text-red-400">{token.sells5m ?? 0}S</span>
                </div>
                {/* LIQUIDITY */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  {fmtUsd(token.liquidity)}
                </div>
                {/* VOL 24H */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  {fmtUsd(token.volume24h)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
