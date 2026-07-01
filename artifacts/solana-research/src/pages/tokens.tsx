import { useListTokens, getListTokensQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function Tokens() {
  const { data: tokens, isLoading } = useListTokens(
    { limit: 50 },
    { query: { refetchInterval: 5000, queryKey: getListTokensQueryKey({ limit: 50 }) } }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tokens</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">LIQUIDITY_AND_SCORING_LEADERBOARD</p>
      </div>

      <div className="border border-border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="font-mono text-xs w-[250px]">TOKEN</TableHead>
              <TableHead className="font-mono text-xs w-[150px]">SCORE</TableHead>
              <TableHead className="font-mono text-xs text-right">PRICE</TableHead>
              <TableHead className="font-mono text-xs text-right">24H CHG</TableHead>
              <TableHead className="font-mono text-xs text-right">LIQUIDITY</TableHead>
              <TableHead className="font-mono text-xs text-right">VOL 24H</TableHead>
              <TableHead className="font-mono text-xs text-right">PUMP PROB</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 15 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-6 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : (
              tokens?.map((token) => (
                <TableRow key={token.mint} className="hover:bg-accent/50">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-mono font-bold">{token.symbol}</span>
                      <span className="text-[10px] text-muted-foreground font-mono truncate w-[150px]">{token.mint}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress 
                        value={token.score} 
                        className={cn(
                          "h-2 flex-1 bg-muted",
                          token.score > 80 ? "[&>div]:bg-success" : 
                          token.score > 50 ? "[&>div]:bg-yellow-500" : 
                          "[&>div]:bg-primary"
                        )} 
                      />
                      <span className="font-mono text-xs w-6 text-right">{token.score}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">${token.price.toFixed(6)}</TableCell>
                  <TableCell className={cn(
                    "text-right font-mono text-sm",
                    (token.change24h || 0) >= 0 ? "text-success" : "text-destructive"
                  )}>
                    {(token.change24h || 0) >= 0 ? "+" : ""}{(token.change24h || 0).toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">${(token.liquidity / 1000).toFixed(1)}k</TableCell>
                  <TableCell className="text-right font-mono text-sm">${(token.volume24h / 1000).toFixed(1)}k</TableCell>
                  <TableCell className="text-right font-mono text-sm">{(token.pumpProbability * 100).toFixed(0)}%</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
