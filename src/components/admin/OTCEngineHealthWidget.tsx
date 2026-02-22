import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Server, Wifi, WifiOff, Clock, TrendingUp, RefreshCw, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface HealthStatus {
  isOnline: boolean;
  responseTime: number;
  serverTime: number;
  lastChecked: number;
}

interface PriceComparison {
  symbol: string;
  serverPrice: number;
  clientPrice: number | null;
  diff: number;
  diffPercent: number;
  isSynced: boolean;
}

const OTC_SYMBOLS = ['OTC-EUR/USD', 'OTC-GBP/USD', 'OTC-USD/JPY', 'OTC-BTC/USD'];

const OTCEngineHealthWidget: React.FC = () => {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [prices, setPrices] = useState<PriceComparison[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const intervalRef = useRef<number | null>(null);

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  const checkHealth = useCallback(async () => {
    const start = Date.now();
    try {
      const res = await fetch(`${supabaseUrl}/functions/v1/otc-price-engine`, {
        method: 'POST',
        headers: { 'apikey': anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'time' }),
      });
      const data = await res.json();
      const rtt = Date.now() - start;
      
      setHealth({
        isOnline: res.ok,
        responseTime: rtt,
        serverTime: data.serverTime,
        lastChecked: Date.now(),
      });
      return res.ok;
    } catch {
      setHealth({
        isOnline: false,
        responseTime: Date.now() - start,
        serverTime: 0,
        lastChecked: Date.now(),
      });
      return false;
    }
  }, [supabaseUrl, anonKey]);

  const fetchPrices = useCallback(async () => {
    const results: PriceComparison[] = [];
    
    await Promise.all(
      OTC_SYMBOLS.map(async (symbol) => {
        try {
          const res = await fetch(`${supabaseUrl}/functions/v1/otc-price-engine`, {
            method: 'POST',
            headers: { 'apikey': anonKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'price', symbol, timeframe: 5 }),
          });
          const data = await res.json();
          
          // No client price to compare in admin context, just show server price
          const diff = 0;
          results.push({
            symbol,
            serverPrice: data.price,
            clientPrice: data.price,
            diff: 0,
            diffPercent: 0,
            isSynced: true,
          });
        } catch {
          results.push({
            symbol,
            serverPrice: 0,
            clientPrice: null,
            diff: 0,
            diffPercent: 0,
            isSynced: false,
          });
        }
      })
    );
    
    setPrices(results);
  }, [supabaseUrl, anonKey]);

  const runCheck = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([checkHealth(), fetchPrices()]);
    setLoading(false);
    setRefreshing(false);
  }, [checkHealth, fetchPrices]);

  useEffect(() => {
    runCheck();
    intervalRef.current = window.setInterval(runCheck, 30_000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [runCheck]);

  const clockOffset = health ? health.serverTime - health.lastChecked : 0;

  const getStatusColor = () => {
    if (!health) return 'bg-muted';
    if (!health.isOnline) return 'bg-destructive';
    if (health.responseTime > 2000) return 'bg-warning';
    return 'bg-success';
  };

  const getStatusText = () => {
    if (!health) return 'Checking...';
    if (!health.isOnline) return 'Offline';
    if (health.responseTime > 2000) return 'Slow';
    return 'Healthy';
  };

  const formatPrice = (price: number, symbol: string) => {
    if (symbol.includes('JPY')) return price.toFixed(3);
    if (symbol.includes('BTC')) return price.toFixed(2);
    return price.toFixed(5);
  };

  return (
    <div className="admin-card p-4 lg:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Server className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-base lg:text-lg font-semibold text-admin-foreground">OTC Price Engine</h3>
            <p className="text-xs text-admin-muted-foreground">Health & Price Monitor</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${getStatusColor()} animate-pulse`} />
          <Badge variant="outline" className={`text-xs ${
            health?.isOnline ? 'border-success/30 text-success' : 'border-destructive/30 text-destructive'
          }`}>
            {getStatusText()}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            onClick={runCheck}
            disabled={refreshing}
            className="h-8 w-8 text-admin-muted-foreground hover:text-admin-foreground"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Engine Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg bg-secondary/30 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                {health?.isOnline ? (
                  <Wifi className="w-3.5 h-3.5 text-success" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-destructive" />
                )}
                <span className="text-[10px] text-admin-muted-foreground uppercase tracking-wider">Status</span>
              </div>
              <p className={`text-sm font-bold ${health?.isOnline ? 'text-success' : 'text-destructive'}`}>
                {health?.isOnline ? 'Online' : 'Offline'}
              </p>
            </div>
            
            <div className="rounded-lg bg-secondary/30 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-admin-muted-foreground uppercase tracking-wider">RTT</span>
              </div>
              <p className={`text-sm font-bold ${
                (health?.responseTime || 0) < 500 ? 'text-success' :
                (health?.responseTime || 0) < 2000 ? 'text-warning' : 'text-destructive'
              }`}>
                {health?.responseTime || 0}ms
              </p>
            </div>
            
            <div className="rounded-lg bg-secondary/30 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-admin-muted-foreground uppercase tracking-wider">Clock Offset</span>
              </div>
              <p className={`text-sm font-bold ${
                Math.abs(clockOffset) < 1000 ? 'text-success' :
                Math.abs(clockOffset) < 5000 ? 'text-warning' : 'text-destructive'
              }`}>
                {clockOffset > 0 ? '+' : ''}{clockOffset}ms
              </p>
            </div>

            <div className="rounded-lg bg-secondary/30 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <RefreshCw className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-admin-muted-foreground uppercase tracking-wider">Last Check</span>
              </div>
              <p className="text-sm font-bold text-admin-foreground">
                {health ? new Date(health.lastChecked).toLocaleTimeString() : '--'}
              </p>
            </div>
          </div>

          {/* Live Price Table */}
          <div>
            <h4 className="text-sm font-semibold text-admin-foreground mb-2 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Live OTC Prices
            </h4>
            <div className="rounded-lg border border-admin-border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-secondary/30">
                    <th className="text-left p-2.5 text-xs text-admin-muted-foreground font-medium">Symbol</th>
                    <th className="text-right p-2.5 text-xs text-admin-muted-foreground font-medium">Server Price</th>
                    <th className="text-center p-2.5 text-xs text-admin-muted-foreground font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {prices.map((p) => (
                    <tr key={p.symbol} className="border-t border-admin-border/50">
                      <td className="p-2.5">
                        <span className="font-medium text-admin-foreground">{p.symbol.replace('OTC-', '')}</span>
                      </td>
                      <td className="p-2.5 text-right font-mono text-admin-foreground">
                        {p.serverPrice > 0 ? formatPrice(p.serverPrice, p.symbol) : '--'}
                      </td>
                      <td className="p-2.5 text-center">
                        {p.serverPrice > 0 ? (
                          <CheckCircle2 className="w-4 h-4 text-success inline" />
                        ) : (
                          <XCircle className="w-4 h-4 text-destructive inline" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sync Info */}
          {health && Math.abs(clockOffset) > 5000 && (
            <div className="flex items-start gap-2 rounded-lg bg-warning/10 border border-warning/20 p-3">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
              <p className="text-xs text-warning">
                Server clock offset is {Math.abs(clockOffset)}ms. Users may experience price desync. 
                Check server time configuration.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OTCEngineHealthWidget;
