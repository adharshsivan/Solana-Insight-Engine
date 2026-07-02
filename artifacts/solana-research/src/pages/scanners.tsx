import { useListScanners, getListScannersQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Zap } from "lucide-react";

function ScannerCard({ scanner }: { scanner: {
  id: string; name: string; description: string;
  status: string; opportunitiesDetected: number;
  successRate: number; avgRoi: number;
  lastTrigger: string | null; latencyMs: number;
}}) {
  const isScanning = scanner.status === "scanning";
  const isError = scanner.status === "error";
  const lastTriggerAge = scanner.lastTrigger
    ? Math.floor((Date.now() - new Date(scanner.lastTrigger).getTime()) / 1000)
    : null;

  return (
    <Card className={cn(
      "bg-card border-border transition-all duration-300",
      isScanning && "border-primary/60 shadow-[0_0_12px_rgba(var(--primary),0.15)]",
    )}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0">
            <CardTitle className="text-sm font-mono truncate">{scanner.name}</CardTitle>
            <CardDescription className="text-[10px] font-mono mt-1 line-clamp-1 opacity-70">
              {scanner.description}
            </CardDescription>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={cn(
              "w-2 h-2 rounded-full",
              isScanning ? "bg-success animate-pulse shadow-[0_0_6px_rgba(34,197,94,0.7)]" :
              isError    ? "bg-destructive" :
              "bg-yellow-500/60"
            )} />
            <span className={cn(
              "text-[10px] font-mono uppercase tracking-wide",
              isScanning ? "text-success" : isError ? "text-destructive" : "text-muted-foreground"
            )}>
              {isScanning ? "SCAN" : isError ? "ERR" : "IDLE"}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Scanning pulse bar */}
        <div className={cn(
          "h-0.5 w-full rounded-full mb-3 overflow-hidden bg-border",
          isScanning && "bg-primary/20"
        )}>
          {isScanning && (
            <div className="h-full bg-primary/70 animate-[scanner-sweep_1.2s_ease-in-out_infinite]" />
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="text-[10px] font-mono text-muted-foreground mb-0.5 uppercase">Success</p>
            <p className="font-mono font-medium text-sm">{scanner.successRate.toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-[10px] font-mono text-muted-foreground mb-0.5 uppercase">Avg ROI</p>
            <p className={cn(
              "font-mono font-medium text-sm",
              scanner.avgRoi > 0 ? "text-success" : "text-destructive"
            )}>
              {scanner.avgRoi > 0 ? "+" : ""}{(scanner.avgRoi * 100).toFixed(3)}%
            </p>
          </div>
          <div>
            <p className="text-[10px] font-mono text-muted-foreground mb-0.5 uppercase">Latency</p>
            <p className="font-mono font-medium text-sm">{scanner.latencyMs.toFixed(0)}ms</p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border flex justify-between items-center text-xs font-mono text-muted-foreground">
          <span className="flex items-center gap-1">
            <Zap className="w-3 h-3 text-yellow-500" />
            {scanner.opportunitiesDetected.toLocaleString()} signals
          </span>
          <span className="flex items-center gap-1">
            {lastTriggerAge !== null ? (
              lastTriggerAge < 5 ? (
                <span className="text-success flex items-center gap-1">
                  <Activity className="w-3 h-3 animate-pulse" />
                  {lastTriggerAge}s ago
                </span>
              ) : (
                <span>{lastTriggerAge < 60 ? `${lastTriggerAge}s ago` : `${Math.floor(lastTriggerAge / 60)}m ago`}</span>
              )
            ) : (
              <span className="opacity-40">no signal yet</span>
            )}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Scanners() {
  const { data: scanners, isLoading } = useListScanners(
    { query: { refetchInterval: 1500, queryKey: getListScannersQueryKey() } }
  );

  const scanning = scanners?.filter(s => s.status === "scanning").length ?? 0;
  const total = scanners?.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Scanners</h1>
          <p className="text-muted-foreground text-sm font-mono mt-1">LIVE_SCANNER_ACTIVITY</p>
        </div>
        {!isLoading && (
          <div className="flex items-center gap-2 text-sm font-mono">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-success">{scanning} SCANNING</span>
            <span className="text-muted-foreground">/ {total} TOTAL</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="bg-card border-border">
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  {[1,2,3].map(j => <Skeleton key={j} className="h-8 w-full" />)}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          scanners?.map((scanner) => (
            <ScannerCard key={scanner.id} scanner={scanner} />
          ))
        )}
      </div>
    </div>
  );
}
