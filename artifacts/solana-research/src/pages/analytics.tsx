import { useGetAnalytics, useGetProfitCurve, useGetScannerPerformance, getGetAnalyticsQueryKey, getGetProfitCurveQueryKey, getGetScannerPerformanceQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function Analytics() {
  const { data: analytics, isLoading: isLoadingAnalytics } = useGetAnalytics(
    { query: { refetchInterval: 5000, queryKey: getGetAnalyticsQueryKey() } }
  );

  const { data: profitCurve, isLoading: isLoadingCurve } = useGetProfitCurve(
    { hours: 24 },
    { query: { refetchInterval: 5000, queryKey: getGetProfitCurveQueryKey({ hours: 24 }) } }
  );

  const { data: performance, isLoading: isLoadingPerf } = useGetScannerPerformance(
    { query: { refetchInterval: 10000, queryKey: getGetScannerPerformanceQueryKey() } }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">PERFORMANCE_METRICS_AND_PROJECTIONS</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {isLoadingAnalytics ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="bg-card border-border">
              <CardHeader className="pb-2"><Skeleton className="h-4 w-24" /></CardHeader>
              <CardContent><Skeleton className="h-8 w-16" /></CardContent>
            </Card>
          ))
        ) : (
          <>
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-mono text-muted-foreground">SHARPE RATIO</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-mono">{analytics?.sharpeRatio.toFixed(2)}</div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-mono text-muted-foreground">MAX DRAWDOWN</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-mono text-destructive">
                  -{analytics?.maxDrawdownPct.toFixed(2)}%
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-mono text-muted-foreground">WIN RATE</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-mono">{(analytics?.winRate || 0).toFixed(1)}%</div>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-mono text-muted-foreground">PROFIT FACTOR</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={cn(
                  "text-2xl font-mono",
                  (analytics?.profitFactor || 0) > 1 ? "text-success" : "text-destructive"
                )}>
                  {analytics?.profitFactor.toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card border-border col-span-2">
          <CardHeader>
            <CardTitle className="font-mono text-sm">PROFIT_CURVE_24H</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {isLoadingCurve ? (
                <Skeleton className="w-full h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={profitCurve || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorPnl" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={(t) => new Date(t).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickMargin={10}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickFormatter={(val) => `$${val}`}
                      domain={['auto', 'auto']}
                    />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '4px' }}
                      labelStyle={{ color: 'hsl(var(--muted-foreground))', fontFamily: 'monospace' }}
                      itemStyle={{ color: 'hsl(var(--foreground))', fontFamily: 'monospace' }}
                      labelFormatter={(l) => new Date(l).toLocaleString()}
                      formatter={(val: number) => [`$${val.toFixed(2)}`, "Balance"]}
                    />
                    <Area type="monotone" dataKey="balance" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorPnl)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border col-span-2">
          <CardHeader>
            <CardTitle className="font-mono text-sm">SCANNER_WIN_RATE</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {isLoadingPerf ? (
                <Skeleton className="w-full h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={performance || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis 
                      dataKey="scannerName" 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={10}
                      tickMargin={10}
                      interval={0}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                      tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                    />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '4px' }}
                      labelStyle={{ color: 'hsl(var(--muted-foreground))', fontFamily: 'monospace' }}
                      itemStyle={{ color: 'hsl(var(--success))', fontFamily: 'monospace' }}
                      formatter={(val: number) => [`${(val * 100).toFixed(1)}%`, "Win Rate"]}
                    />
                    <Bar dataKey="winRate" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
