import { useListTokens, getListTokensQueryKey } from "@workspace/api-client-react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, useEffect, useState } from "react";

interface TickItem {
  symbol: string;
  price: number;
  change1h: number;
  change5m: number;
  buys5m: number;
  sells5m: number;
  prevPrice?: number;
}

function TickerItem({ item }: { item: TickItem }) {
  const [flash, setFlash] = useState<"up" | "down" | null>(null);
  const prevRef = useRef(item.price);

  useEffect(() => {
    if (item.price !== prevRef.current) {
      setFlash(item.price > prevRef.current ? "up" : "down");
      prevRef.current = item.price;
      const t = setTimeout(() => setFlash(null), 600);
      return () => clearTimeout(t);
    }
  }, [item.price]);

  const up = item.change1h >= 0;

  const fmt = (p: number) => {
    if (p >= 1000) return `$${p.toFixed(2)}`;
    if (p >= 1) return `$${p.toFixed(3)}`;
    if (p >= 0.01) return `$${p.toFixed(4)}`;
    if (p >= 0.0001) return `$${p.toFixed(6)}`;
    return `$${p.toExponential(2)}`;
  };

  return (
    <span className="inline-flex items-center gap-1.5 px-4 shrink-0">
      <span className="font-bold text-foreground">{item.symbol}</span>
      <span
        className={cn(
          "font-mono transition-colors duration-300",
          flash === "up"   ? "text-green-400" :
          flash === "down" ? "text-red-400"   : "text-muted-foreground"
        )}
      >
        {fmt(item.price)}
      </span>
      <span className={cn("flex items-center gap-0.5 text-[10px]", up ? "text-green-400" : "text-red-400")}>
        {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {up ? "+" : ""}{item.change1h.toFixed(2)}%
      </span>
      <span className="text-[10px] text-muted-foreground/60 font-mono">
        {item.buys5m}B/{item.sells5m}S
      </span>
      <span className="text-muted-foreground/30 ml-2">·</span>
    </span>
  );
}

export function TickerBar() {
  const { data: tokens } = useListTokens(
    { limit: 20 },
    { query: { refetchInterval: 2000, queryKey: getListTokensQueryKey({ limit: 20 }) } }
  );

  const items: TickItem[] = (tokens ?? [])
    .filter(t => t.symbol !== "USDC" && t.symbol !== "USDT")
    .map(t => ({
      symbol: t.symbol,
      price: t.price,
      change1h: t.change1h ?? 0,
      change5m: t.change5m ?? 0,
      buys5m: t.buys5m ?? 0,
      sells5m: t.sells5m ?? 0,
    }));

  if (items.length === 0) return null;

  // Duplicate for seamless loop
  const doubled = [...items, ...items];

  return (
    <div className="border-b border-border bg-card/80 overflow-hidden h-8 flex items-center text-xs font-mono">
      <div className="flex shrink-0 text-muted-foreground text-[10px] px-3 border-r border-border font-bold uppercase tracking-widest whitespace-nowrap">
        LIVE
      </div>
      <div className="flex-1 overflow-hidden relative">
        <div className="ticker-scroll flex whitespace-nowrap">
          {doubled.map((item, i) => (
            <TickerItem key={`${item.symbol}-${i}`} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
