import { useListScanners, getListScannersQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity } from "lucide-react";

export default function Scanners() {
  const { data: scanners, isLoading } = useListScanners(
    { query: { refetchInterval: 3000, queryKey: getListScannersQueryKey() } }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Scanners</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">MODULE_STATE_MONITOR</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="bg-card border-border">
              <CardHeader className="pb-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Skeleton className="h-4 w-12 mb-1" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                  <div>
                    <Skeleton className="h-4 w-12 mb-1" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          scanners?.map((scanner) => (
            <Card key={scanner.id} className="bg-card border-border hover:border-primary/50 transition-colors">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg font-mono">{scanner.name}</CardTitle>
                    <CardDescription className="text-xs font-mono mt-1 line-clamp-1">{scanner.description}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "w-2.5 h-2.5 rounded-full",
                      scanner.status === 'scanning' ? "bg-success animate-pulse shadow-[0_0_8px_rgba(var(--success),0.5)]" :
                      scanner.status === 'error' ? "bg-destructive" :
                      "bg-yellow-500"
                    )} />
                    <span className="text-[10px] font-mono text-muted-foreground uppercase">{scanner.status}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 border-t border-border pt-4">
                  <div>
                    <p className="text-[10px] font-mono text-muted-foreground mb-1 uppercase">Success</p>
                    <p className="font-mono font-medium text-sm">{(scanner.successRate * 100).toFixed(1)}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono text-muted-foreground mb-1 uppercase">Avg ROI</p>
                    <p className={cn(
                      "font-mono font-medium text-sm",
                      scanner.avgRoi > 0 ? "text-success" : "text-destructive"
                    )}>
                      {scanner.avgRoi > 0 ? "+" : ""}{(scanner.avgRoi * 100).toFixed(3)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono text-muted-foreground mb-1 uppercase">Latency</p>
                    <p className="font-mono font-medium text-sm">{scanner.latencyMs.toFixed(0)}ms</p>
                  </div>
                </div>
                <div className="mt-4 flex justify-between items-center text-xs font-mono text-muted-foreground">
                  <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> Signals: {scanner.opportunitiesDetected}</span>
                  {scanner.lastTrigger && <span>Last: {new Date(scanner.lastTrigger).toLocaleTimeString()}</span>}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
