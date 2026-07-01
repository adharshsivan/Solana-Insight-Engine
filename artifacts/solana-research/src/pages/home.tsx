import { useListOpportunities, useGetWallet, useGetAnalytics, getListOpportunitiesQueryKey, getGetWalletQueryKey, getGetAnalyticsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, ArrowRight, CheckCircle2, TrendingUp, Wallet, Clock, AlertTriangle, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: opportunities, isLoading: isLoadingOpps } = useListOpportunities(
    { limit: 10 },
    { query: { refetchInterval: 3000, queryKey: getListOpportunitiesQueryKey({ limit: 10 }) } }
  );

  const { data: wallet, isLoading: isLoadingWallet } = useGetWallet({
    query: { refetchInterval: 3000, queryKey: getGetWalletQueryKey() }
  });

  const { data: analytics, isLoading: isLoadingAnalytics } = useGetAnalytics({
    query: { refetchInterval: 5000, queryKey: getGetAnalyticsQueryKey() }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Command Center</h1>
          <p className="text-muted-foreground text-sm font-mono mt-1">REAL_TIME_MONITORING_ACTIVE</p>
        </div>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground font-mono">PAPER_EQUITY</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingWallet ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className="text-2xl font-bold font-mono">${wallet?.balance.toFixed(2)}</div>
                <p className={cn(
                  "text-xs font-mono mt-1 flex items-center",
                  (wallet?.totalPnl || 0) >= 0 ? "text-success" : "text-destructive"
                )}>
                  {(wallet?.totalPnl || 0) >= 0 ? "+" : "-"}${Math.abs(wallet?.totalPnl || 0).toFixed(2)} ({(wallet?.totalPnlPct || 0).toFixed(2)}%)
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground font-mono">WIN_RATE</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingAnalytics ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className="text-2xl font-bold font-mono">{(analytics?.winRate || 0).toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  {analytics?.opportunitiesExecuted || 0} EXECUTED
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground font-mono">AVG_LATENCY</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingAnalytics ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className="text-2xl font-bold font-mono">{analytics?.avgHoldTimeMs.toFixed(0)}ms</div>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  EXECUTION_DELAY
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground font-mono">SHARPE_RATIO</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingAnalytics ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className="text-2xl font-bold font-mono">{(analytics?.sharpeRatio || 0).toFixed(2)}</div>
                <p className="text-xs text-muted-foreground font-mono mt-1">
                  RISK_ADJUSTED_RETURN
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Opportunities Feed */}
        <Card className="lg:col-span-2 bg-card border-border flex flex-col h-[600px]">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-base font-mono flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary animate-pulse" />
              LIVE_OPPORTUNITIES_STREAM
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0">
            {isLoadingOpps ? (
              <div className="p-4 space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : opportunities?.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                <Search className="h-8 w-8 mb-2 opacity-50" />
                <p className="font-mono text-sm">NO_ACTIVE_OPPORTUNITIES</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {opportunities?.map(opp => (
                  <div key={opp.id} className="p-4 hover:bg-accent/50 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "px-1.5 py-0.5 text-[10px] font-bold rounded font-mono",
                          opp.grade.startsWith('A') ? "bg-success/20 text-success" :
                          opp.grade.startsWith('B') ? "bg-yellow-500/20 text-yellow-500" :
                          "bg-muted text-muted-foreground"
                        )}>
                          {opp.grade}
                        </span>
                        <span className="font-mono text-sm font-medium">{opp.tokenPair}</span>
                      </div>
                      <div className="text-right">
                        <span className={cn(
                          "font-mono text-sm font-bold",
                          opp.netRoi > 0 ? "text-success" : "text-destructive"
                        )}>
                          {opp.netRoi > 0 ? "+" : ""}{(opp.netRoi * 100).toFixed(4)}%
                        </span>
                        <p className="text-[10px] text-muted-foreground font-mono uppercase">EST_NET_ROI</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-xs font-mono text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate max-w-[80px]">{opp.dexA}</span>
                        <ArrowRight className="h-3 w-3" />
                        <span className="truncate max-w-[80px]">{opp.dexB}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CONF: {opp.confidence}%</span>
                        <span className={cn(
                          "uppercase",
                          opp.estimatedCompetition === 'low' ? "text-success" :
                          opp.estimatedCompetition === 'extreme' ? "text-destructive" :
                          "text-yellow-500"
                        )}>
                          COMP: {opp.estimatedCompetition}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* System Status / Scanners Summary */}
        <Card className="bg-card border-border h-[600px] flex flex-col">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-base font-mono flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              SYSTEM_DIAGNOSTICS
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-6 overflow-y-auto">
            <div className="space-y-2">
              <h3 className="text-xs font-mono text-muted-foreground">TOP_PERFORMING_SCANNER</h3>
              <div className="bg-accent/30 border border-border rounded p-3">
                {isLoadingAnalytics ? <Skeleton className="h-10 w-full" /> : (
                  <>
                    <div className="font-mono text-sm font-medium truncate">{analytics?.bestScanner || 'N/A'}</div>
                    <div className="mt-2 text-xs text-success font-mono">OPTIMAL_SIGNAL_DETECTED</div>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-mono text-muted-foreground">LIFETIME_METRICS</h3>
              <div className="space-y-2 text-sm font-mono">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">TOTAL_DETECTED</span>
                  <span>{analytics?.totalOpportunitiesDetected.toLocaleString() || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">TOTAL_EXECUTED</span>
                  <span>{analytics?.opportunitiesExecuted.toLocaleString() || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">AVG_SPREAD</span>
                  <span>{(analytics?.avgSpread || 0).toFixed(4)}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">PROFIT_FACTOR</span>
                  <span className={cn((analytics?.profitFactor || 0) > 1 ? "text-success" : "text-destructive")}>
                    {(analytics?.profitFactor || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">MAX_DRAWDOWN</span>
                  <span className="text-destructive">
                    -{(analytics?.maxDrawdownPct || 0).toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
