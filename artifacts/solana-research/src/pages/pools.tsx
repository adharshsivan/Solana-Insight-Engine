import { useListPools, getListPoolsQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useRef, useEffect, useState } from "react";

const DEX_COLORS: Record<string, string> = {
  Raydium:  "border-blue-500/50 text-blue-400 bg-blue-500/10",
  Orca:     "border-purple-500/50 text-purple-400 bg-purple-500/10",
  Meteora:  "border-cyan-500/50 text-cyan-400 bg-cyan-500/10",
  PumpSwap: "border-pink-500/50 text-pink-400 bg-pink-500/10",
  Phoenix:  "border-orange-500/50 text-orange-400 bg-orange-500/10",
  OpenBook: "border-yellow-500/50 text-yellow-400 bg-yellow-500/10",
};

function FlashValue({ value, children, className }: { value: number; children: React.ReactNode; className?: string }) {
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

  return <span className={cn("rounded px-0.5", cls, className)}>{children}</span>;
}

const COL = "grid-cols-[105px_135px_116px_72px_72px_116px_100px_100px_80px]";
const HDRS = ["DEX","PAIR","PRICE","5M %","1H %","BUYS/SELLS","LIQUIDITY","VOL 1H","SPREAD"];
const ALIGNS = ["text-left","text-left","text-right","text-right","text-right","text-right","text-right","text-right","text-right"];

export default function Pools() {
  const { data: pools, isLoading } = useListPools(
    { limit: 60 },
    { query: { refetchInterval: 2000, queryKey: getListPoolsQueryKey({ limit: 60 }) } }
  );

  const fmtPrice = (p: number) => {
    if (p >= 1000) return `$${p.toFixed(2)}`;
    if (p >= 1) return `$${p.toFixed(3)}`;
    if (p >= 0.0001) return `$${p.toFixed(6)}`;
    return `$${p.toExponential(2)}`;
  };

  const fmtUsd = (n: number) =>
    n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` :
    n >= 1_000 ? `$${(n / 1_000).toFixed(0)}k` : `$${n.toFixed(0)}`;

  const pct = (n: number) => (
    <span className={n >= 0 ? "text-green-400" : "text-red-400"}>
      {n >= 0 ? "+" : ""}{n.toFixed(2)}%
    </span>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">DEX Pools</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">LIVE_POOL_STATE · REAL_DEXSCREENER_DATA</p>
      </div>

      <div className="border border-border rounded-md bg-card overflow-x-auto">
        {/* Header */}
        <div className={cn("grid min-w-[896px] bg-muted/50 border-b border-border", COL)}>
          {HDRS.map((h, i) => (
            <div key={h} className={cn("h-10 px-2 flex items-center font-mono text-xs text-muted-foreground font-medium", ALIGNS[i])}>
              {h}
            </div>
          ))}
        </div>

        {/* Rows */}
        <div className="min-w-[896px]">
          {isLoading ? (
            Array.from({ length: 15 }).map((_, i) => (
              <div key={i} className={cn("grid border-b border-border last:border-0", COL)}>
                {Array.from({ length: 9 }).map((_, j) => (
                  <div key={j} className="p-2 flex items-center"><Skeleton className="h-4 w-14" /></div>
                ))}
              </div>
            ))
          ) : (
            pools?.map((pool) => (
              <div key={pool.id} className={cn("grid border-b border-border last:border-0 hover:bg-accent/50 transition-colors", COL)}>
                {/* DEX */}
                <div className="p-2 flex items-center">
                  <span className={cn(
                    "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium border",
                    DEX_COLORS[pool.dex] ?? "border-border text-muted-foreground"
                  )}>
                    {pool.dex}
                  </span>
                </div>
                {/* PAIR */}
                <div className="p-2 flex items-center font-mono text-sm font-medium truncate">{pool.tokenPair}</div>
                {/* PRICE */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  <FlashValue value={pool.priceA}>
                    {fmtPrice(pool.priceA)}
                  </FlashValue>
                </div>
                {/* 5M */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  <FlashValue value={pool.priceChange5m ?? 0}>
                    {pct(pool.priceChange5m ?? 0)}
                  </FlashValue>
                </div>
                {/* 1H */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  {pct(pool.priceChange1h ?? 0)}
                </div>
                {/* BUYS/SELLS */}
                <div className="p-2 flex items-center justify-end font-mono text-xs gap-0.5">
                  <span className="text-green-400">{pool.buys5m ?? 0}B</span>
                  <span className="text-muted-foreground">/</span>
                  <span className="text-red-400">{pool.sells5m ?? 0}S</span>
                </div>
                {/* LIQUIDITY */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  {fmtUsd(pool.liquidity)}
                </div>
                {/* VOL 1H */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  <FlashValue value={pool.volume1h}>
                    {fmtUsd(pool.volume1h)}
                  </FlashValue>
                </div>
                {/* SPREAD */}
                <div className="p-2 flex items-center justify-end font-mono text-sm">
                  {pool.spread != null ? (
                    <span className={pool.spread > 0.5 ? "text-green-400 font-bold" : "text-muted-foreground"}>
                      {pool.spread.toFixed(3)}%
                    </span>
                  ) : (
                    <span className="text-muted-foreground/40">—</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
