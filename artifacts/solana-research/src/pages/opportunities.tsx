import { useListOpportunities, getListOpportunitiesQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

export default function Opportunities() {
  const { data: opportunities, isLoading } = useListOpportunities(
    {},
    { query: { refetchInterval: 3000, queryKey: getListOpportunitiesQueryKey() } }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Opportunities</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">REAL_TIME_ARBITRAGE_SIGNALS</p>
      </div>

      <div className="border border-border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="font-mono text-xs">GRADE</TableHead>
              <TableHead className="font-mono text-xs">PAIR</TableHead>
              <TableHead className="font-mono text-xs">SCANNER</TableHead>
              <TableHead className="font-mono text-xs text-right">CONFIDENCE</TableHead>
              <TableHead className="font-mono text-xs text-right">SPREAD</TableHead>
              <TableHead className="font-mono text-xs text-right">NET ROI</TableHead>
              <TableHead className="font-mono text-xs text-right">COMPETITION</TableHead>
              <TableHead className="font-mono text-xs text-right">STATUS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-6 w-8" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : opportunities?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <Search className="h-8 w-8 mb-2 opacity-50" />
                    <span className="font-mono text-sm">NO_SIGNALS_DETECTED</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              opportunities?.map((opp) => (
                <TableRow key={opp.id} className="hover:bg-accent/50 group">
                  <TableCell>
                    <span className={cn(
                      "px-2 py-1 text-xs font-bold rounded font-mono",
                      opp.grade.startsWith('A') ? "bg-success/20 text-success" :
                      opp.grade.startsWith('B') ? "bg-yellow-500/20 text-yellow-500" :
                      "bg-muted text-muted-foreground"
                    )}>
                      {opp.grade}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium">{opp.tokenPair}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{opp.scanner}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{opp.confidence}%</TableCell>
                  <TableCell className="text-right font-mono text-sm">{(opp.spreadPct * 100).toFixed(2)}%</TableCell>
                  <TableCell className={cn(
                    "text-right font-mono text-sm font-bold",
                    opp.netRoi > 0 ? "text-success" : "text-destructive"
                  )}>
                    {opp.netRoi > 0 ? "+" : ""}{(opp.netRoi * 100).toFixed(4)}%
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={cn(
                      "text-xs font-mono uppercase",
                      opp.estimatedCompetition === 'low' ? "text-success" :
                      opp.estimatedCompetition === 'extreme' ? "text-destructive" :
                      "text-yellow-500"
                    )}>
                      {opp.estimatedCompetition}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={opp.status === 'active' ? "default" : "secondary"} className="font-mono text-[10px]">
                      {opp.status}
                    </Badge>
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
