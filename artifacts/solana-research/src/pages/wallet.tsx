import { useState } from "react";
import { useGetWallet, useResetWallet, useGetProfitCurve, getGetWalletQueryKey, getGetProfitCurveQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { AreaChart, Area, ResponsiveContainer, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Wallet as WalletIcon, RefreshCw, AlertTriangle } from "lucide-react";

const PRESET_CAPITALS = [50, 100, 500, 1000];

export default function Wallet() {
  const { toast } = useToast();
  const [selectedCapital, setSelectedCapital] = useState<number>(100);
  const [customInput, setCustomInput] = useState<string>("");

  const { data: wallet, isLoading: isLoadingWallet } = useGetWallet(
    { query: { refetchInterval: 3000, queryKey: getGetWalletQueryKey() } }
  );

  const { data: profitCurve, isLoading: isLoadingCurve } = useGetProfitCurve(
    { hours: 24 },
    { query: { refetchInterval: 5000, queryKey: getGetProfitCurveQueryKey({ hours: 24 }) } }
  );

  const resetMutation = useResetWallet();

  const handleCustomChange = (val: string) => {
    setCustomInput(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) {
      setSelectedCapital(Math.round(num * 100) / 100);
    }
  };

  const handlePresetClick = (cap: number) => {
    setSelectedCapital(cap);
    setCustomInput("");
  };

  const effectiveCapital = customInput
    ? (parseFloat(customInput) > 0 ? parseFloat(customInput) : selectedCapital)
    : selectedCapital;

  const handleReset = () => {
    if (effectiveCapital <= 0 || isNaN(effectiveCapital)) {
      toast({ title: "Invalid Amount", description: "Enter a positive capital amount.", variant: "destructive" });
      return;
    }
    resetMutation.mutate(
      { data: { startingCapital: effectiveCapital } },
      {
        onSuccess: () => {
          toast({
            title: "Wallet Reset",
            description: `Paper balance set to $${effectiveCapital.toFixed(2)}.`,
          });
        },
        onError: () => {
          toast({
            title: "Reset Failed",
            description: "Could not reset the paper wallet.",
            variant: "destructive",
          });
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Paper Wallet</h1>
        <p className="text-muted-foreground text-sm font-mono mt-1">CAPITAL_ALLOCATION_AND_SIMULATION</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 md:col-span-2 bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-mono text-lg">
              <WalletIcon className="w-5 h-5" />
              CURRENT_EQUITY
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingWallet ? (
              <div className="space-y-4">
                <Skeleton className="h-16 w-48" />
                <Skeleton className="h-8 w-32" />
              </div>
            ) : (
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                  <div className="text-5xl font-mono font-bold tracking-tight">
                    ${wallet?.balance.toFixed(2)}
                  </div>
                  <div className="mt-4 space-y-1">
                    <p className="text-sm font-mono text-muted-foreground uppercase">Net P&L</p>
                    <p className={cn(
                      "text-xl font-mono font-medium",
                      (wallet?.totalPnl || 0) >= 0 ? "text-success" : "text-destructive"
                    )}>
                      {(wallet?.totalPnl || 0) >= 0 ? "+" : "-"}${Math.abs(wallet?.totalPnl || 0).toFixed(2)} ({(wallet?.totalPnlPct || 0).toFixed(2)}%)
                    </p>
                  </div>
                </div>

                <div className="flex-1 max-w-sm h-[120px] bg-accent/20 rounded-md border border-border p-2">
                  {isLoadingCurve ? (
                    <Skeleton className="w-full h-full" />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={profitCurve || []}>
                        <defs>
                          <linearGradient id="colorMiniPnl" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <YAxis domain={['auto', 'auto']} hide />
                        <Area type="monotone" dataKey="balance" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorMiniPnl)" isAnimationActive={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 border-t border-border pt-6">
              <div>
                <p className="text-xs font-mono text-muted-foreground mb-1 uppercase">Total Trades</p>
                <p className="font-mono text-sm font-medium">{wallet?.totalTrades || 0}</p>
              </div>
              <div>
                <p className="text-xs font-mono text-muted-foreground mb-1 uppercase">Win / Loss</p>
                <p className="font-mono text-sm font-medium text-success">{wallet?.winningTrades || 0} <span className="text-muted-foreground">/</span> <span className="text-destructive">{wallet?.losingTrades || 0}</span></p>
              </div>
              <div>
                <p className="text-xs font-mono text-muted-foreground mb-1 uppercase">Fees Paid</p>
                <p className="font-mono text-sm font-medium">${(wallet?.totalFeesPaid || 0).toFixed(4)}</p>
              </div>
              <div>
                <p className="text-xs font-mono text-muted-foreground mb-1 uppercase">Starting Cap</p>
                <p className="font-mono text-sm font-medium">${(wallet?.startingCapital || 0).toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1 bg-card border-border">
          <CardHeader>
            <CardTitle className="font-mono text-sm flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-muted-foreground" />
              SYSTEM_RESET
            </CardTitle>
            <CardDescription className="font-mono text-xs">Reset simulation history and paper capital.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="bg-destructive/10 border border-destructive/30 rounded p-3 text-sm text-destructive flex gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-medium font-mono uppercase">Warning</p>
                <p className="text-xs mt-1">This will permanently clear trade history and analytics for the current session.</p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-mono text-muted-foreground uppercase">Select New Capital</label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_CAPITALS.map(cap => (
                  <Button
                    key={cap}
                    variant={selectedCapital === cap && !customInput ? "default" : "outline"}
                    className="font-mono text-xs"
                    onClick={() => handlePresetClick(cap)}
                  >
                    ${cap.toLocaleString()}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-muted-foreground uppercase">Custom Amount</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-sm">$</span>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Enter any amount…"
                  value={customInput}
                  onChange={e => handleCustomChange(e.target.value)}
                  className="pl-7 font-mono text-sm bg-background"
                />
              </div>
              {customInput && parseFloat(customInput) > 0 && (
                <p className="text-xs font-mono text-success">
                  Will reset to ${parseFloat(customInput).toFixed(2)}
                </p>
              )}
            </div>

            <Button
              variant="destructive"
              className="w-full font-mono font-bold uppercase tracking-wider"
              onClick={handleReset}
              disabled={resetMutation.isPending || effectiveCapital <= 0 || isNaN(effectiveCapital)}
            >
              {resetMutation.isPending ? "RESETTING..." : `RESET TO $${effectiveCapital > 0 ? effectiveCapital.toFixed(2) : "?"}`}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
