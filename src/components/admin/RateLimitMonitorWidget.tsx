import React, { useEffect, useState } from 'react';
import { Shield, AlertTriangle, Clock, User, Globe, Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { format, formatDistanceToNow } from 'date-fns';

interface RateLimitLog {
  id: string;
  user_id: string | null;
  ip_address: string | null;
  endpoint: string;
  request_count: number;
  limit_threshold: number;
  window_seconds: number;
  blocked_at: string;
  user_agent: string | null;
  metadata: {
    identifier?: string;
    retry_after?: number;
    key_prefix?: string;
  } | null;
}

interface RateLimitStats {
  total: number;
  last24h: number;
  byEndpoint: Record<string, number>;
}

const RateLimitMonitorWidget: React.FC = () => {
  const [logs, setLogs] = useState<RateLimitLog[]>([]);
  const [stats, setStats] = useState<RateLimitStats>({ total: 0, last24h: 0, byEndpoint: {} });
  const [isLoading, setIsLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('rate_limit_logs')
        .select('*')
        .order('blocked_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const typedData = (data || []) as RateLimitLog[];
      setLogs(typedData);

      // Calculate stats
      const now = new Date();
      const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const byEndpoint: Record<string, number> = {};
      let last24hCount = 0;

      typedData.forEach(log => {
        byEndpoint[log.endpoint] = (byEndpoint[log.endpoint] || 0) + 1;
        if (new Date(log.blocked_at) > last24h) {
          last24hCount++;
        }
      });

      setStats({
        total: typedData.length,
        last24h: last24hCount,
        byEndpoint,
      });
    } catch (error) {
      console.error('Failed to fetch rate limit logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('rate_limit_logs_realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'rate_limit_logs',
        },
        (payload) => {
          const newLog = payload.new as RateLimitLog;
          setLogs(prev => [newLog, ...prev].slice(0, 50));
          setStats(prev => ({
            ...prev,
            total: prev.total + 1,
            last24h: prev.last24h + 1,
            byEndpoint: {
              ...prev.byEndpoint,
              [newLog.endpoint]: (prev.byEndpoint[newLog.endpoint] || 0) + 1,
            },
          }));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getEndpointColor = (endpoint: string): string => {
    if (endpoint.includes('trade')) return 'bg-warning/10 text-warning border-warning/20';
    if (endpoint.includes('payment') || endpoint.includes('nowpay')) return 'bg-destructive/10 text-destructive border-destructive/20';
    return 'bg-primary/10 text-primary border-primary/20';
  };

  const formatEndpoint = (endpoint: string): string => {
    return endpoint.replace('/', '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (isLoading) {
    return (
      <div className="admin-card p-4 lg:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-primary" />
          <h3 className="text-base lg:text-lg font-semibold text-admin-foreground">Rate Limit Monitor</h3>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="admin-card p-4 lg:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          <h3 className="text-base lg:text-lg font-semibold text-admin-foreground">Rate Limit Monitor</h3>
        </div>
        {stats.last24h > 0 && (
          <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20 animate-pulse">
            <AlertTriangle className="w-3 h-3 mr-1" />
            {stats.last24h} blocked (24h)
          </Badge>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-secondary/30 rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-admin-foreground">{stats.total}</p>
          <p className="text-xs text-admin-muted-foreground">Total Blocked</p>
        </div>
        <div className="bg-secondary/30 rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-warning">{stats.last24h}</p>
          <p className="text-xs text-admin-muted-foreground">Last 24h</p>
        </div>
        <div className="bg-secondary/30 rounded-lg p-3 text-center">
          <p className="text-lg font-bold text-admin-foreground">{Object.keys(stats.byEndpoint).length}</p>
          <p className="text-xs text-admin-muted-foreground">Endpoints</p>
        </div>
      </div>

      {/* Endpoint Breakdown */}
      {Object.keys(stats.byEndpoint).length > 0 && (
        <div className="mb-4">
          <p className="text-xs text-admin-muted-foreground mb-2">By Endpoint</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(stats.byEndpoint).slice(0, 5).map(([endpoint, count]) => (
              <Badge key={endpoint} variant="outline" className={getEndpointColor(endpoint)}>
                {formatEndpoint(endpoint)}: {count}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Recent Blocked Requests */}
      <div>
        <p className="text-xs text-admin-muted-foreground mb-2 flex items-center gap-1">
          <Activity className="w-3 h-3" />
          Recent Blocked Requests
        </p>
        
        {logs.length === 0 ? (
          <div className="text-center py-6 text-admin-muted-foreground">
            <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No blocked requests yet</p>
            <p className="text-xs">Rate limiting is active and monitoring</p>
          </div>
        ) : (
          <ScrollArea className="h-[200px]">
            <div className="space-y-2">
              {logs.map((log) => (
                <div key={log.id} className="flex items-start gap-3 p-2 rounded-lg bg-secondary/20 hover:bg-secondary/30 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={getEndpointColor(log.endpoint)}>
                        {formatEndpoint(log.endpoint)}
                      </Badge>
                      <span className="text-xs text-admin-muted-foreground">
                        {log.limit_threshold}/{log.window_seconds}s limit
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-admin-muted-foreground">
                      {log.user_id ? (
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {log.user_id.slice(0, 8)}...
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          {log.ip_address || 'Unknown IP'}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(log.blocked_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  );
};

export default RateLimitMonitorWidget;
