import { Link, useLocation } from "wouter";
import { Activity, LayoutDashboard, Search, Coins, ArrowLeftRight, History, BarChart3, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { TickerBar } from "./ticker-bar";

const NAV_ITEMS = [
  { href: "/", label: "Command Center", icon: LayoutDashboard },
  { href: "/opportunities", label: "Opportunities", icon: Search },
  { href: "/scanners", label: "Scanners", icon: Activity },
  { href: "/tokens", label: "Tokens", icon: Coins },
  { href: "/pools", label: "DEX Pools", icon: ArrowLeftRight },
  { href: "/trades", label: "Trade History", icon: History },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/wallet", label: "Wallet", icon: Wallet },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col fixed inset-y-0 z-10">
        <div className="h-14 flex items-center px-4 border-b border-border">
          <div className="flex items-center gap-2 text-primary font-bold tracking-tight">
            <Activity className="w-5 h-5" />
            <span>SOLANA.RESEARCH</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4 px-2">
          <div className="text-xs font-mono text-muted-foreground mb-4 px-2">SYSTEM.MODULES</div>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 text-sm rounded-sm font-medium transition-colors cursor-pointer",
                      isActive 
                        ? "bg-accent text-accent-foreground" 
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    )}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 border-t border-border">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span>NETWORK</span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
              LIVE
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 min-h-screen flex flex-col">
        {/* Live price ticker */}
        <TickerBar />

        <div className="flex-1 p-6 overflow-x-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
