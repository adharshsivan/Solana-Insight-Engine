import { useListPools, getListPoolsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function Pools() {
  const { data: pools, isLoading } = useListPools(
    { limit: 50 },
    { query: { refetchInterval: 3000, queryKey: getListPoolsQueryKey({ limit: 50 }) } }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">DEX Pools</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">LIQUIDITY_RESERVE_STATE</p>
      </div>

      <div className="border border-border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="font-mono text-xs w-[120px]">DEX</TableHead>
              <TableHead className="font-mono text-xs">PAIR</TableHead>
              <TableHead className="font-mono text-xs text-right">PRICE A</TableHead>
              <TableHead className="font-mono text-xs text-right">PRICE B</TableHead>
              <TableHead className="font-mono text-xs text-right">LIQUIDITY</TableHead>
              <TableHead className="font-mono text-xs text-right">VOL 24H</TableHead>
              <TableHead className="font-mono text-xs text-right">SPREAD</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 15 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : (
              pools?.map((pool) => (
                <TableRow key={pool.id} className="hover:bg-accent/50">
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-[10px] bg-background">
                      {pool.dex}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium">{pool.tokenPair}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-muted-foreground">{pool.priceA.toFixed(6)}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-muted-foreground">{pool.priceB.toFixed(6)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">${(pool.liquidity / 1000).toFixed(1)}k</TableCell>
                  <TableCell className="text-right font-mono text-sm">${(pool.volume24h / 1000).toFixed(1)}k</TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {pool.spread !== undefined && pool.spread !== null ? `${(pool.spread * 100).toFixed(3)}%` : '-'}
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
