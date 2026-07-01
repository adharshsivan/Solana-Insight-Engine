import { useListTrades, getListTradesQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock } from "lucide-react";

export default function Trades() {
  const { data: trades, isLoading } = useListTrades(
    { limit: 50 },
    { query: { refetchInterval: 3000, queryKey: getListTradesQueryKey({ limit: 50 }) } }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Trade History</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">SIMULATED_EXECUTION_LOG</p>
      </div>

      <div className="border border-border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="font-mono text-xs w-[180px]">TIMESTAMP</TableHead>
              <TableHead className="font-mono text-xs">PAIR</TableHead>
              <TableHead className="font-mono text-xs">SCANNER</TableHead>
              <TableHead className="font-mono text-xs text-right">PNL ($)</TableHead>
              <TableHead className="font-mono text-xs text-right">PNL (%)</TableHead>
              <TableHead className="font-mono text-xs text-right">HOLD TIME</TableHead>
              <TableHead className="font-mono text-xs text-right">FEES</TableHead>
              <TableHead className="font-mono text-xs text-right">STATUS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 15 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : trades?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground font-mono text-sm">
                  NO_TRADES_RECORDED
                </TableCell>
              </TableRow>
            ) : (
              trades?.map((trade) => (
                <TableRow key={trade.id} className="hover:bg-accent/50">
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {new Date(trade.executedAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium">{trade.tokenPair}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{trade.scanner}</TableCell>
                  <TableCell className={cn(
                    "text-right font-mono text-sm font-bold",
                    trade.pnl >= 0 ? "text-success" : "text-destructive"
                  )}>
                    {trade.pnl >= 0 ? "+" : "-"}${Math.abs(trade.pnl).toFixed(4)}
                  </TableCell>
                  <TableCell className={cn(
                    "text-right font-mono text-sm",
                    trade.pnlPct >= 0 ? "text-success" : "text-destructive"
                  )}>
                    {trade.pnlPct >= 0 ? "+" : ""}{(trade.pnlPct * 100).toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    <div className="flex justify-end items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {trade.holdTimeMs}ms
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    ${trade.fees.toFixed(4)}
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={cn(
                      "text-[10px] font-mono font-bold uppercase",
                      trade.success ? "text-success" : "text-destructive"
                    )}>
                      {trade.success ? "SUCCESS" : "FAILED"}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
