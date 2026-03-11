import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { useDemoMode } from './DemoModeContext';
import { useWebSocketPrices } from '@/hooks/useWebSocketPrices';
import { useForexRates } from '@/hooks/useForexRates';
import { useOTCMarketPrices } from '@/hooks/useOTCMarketPrices';
import { useOTCSettings } from '@/hooks/useOTCSettings';
import { otcPriceStore } from '@/stores/otcPriceStore';
import { getServerTime } from '@/hooks/useServerTimeSync';

// Trade placement is handled server-side via Edge Function for accurate pricing
// OTC prices are now synced via otcPriceStore for exact entry price matching


export interface Market {
  id: string;
  symbol: string;
  name: string;
  type: 'forex' | 'crypto' | 'otc';
  current_price: number;
  change_24h: number;
  profit_percentage: number;
  is_active: boolean;
  icon?: string;
}

export interface Trade {
  id: string;
  user_id: string;
  market_id: string;
  market_symbol: string;
  amount: number;
  direction: 'call' | 'put';
  entry_price: number;
  exit_price?: number;
  expiry_time: number; // in seconds
  status: 'open' | 'won' | 'lost' | 'refund';
  profit?: number;
  is_demo: boolean;
  created_at: string;
  closed_at?: string;
}

/** Compute ms remaining for an open trade. Returns 0 if expired. */
export function getTradeCountdownMs(trade: Trade): number {
  const createdAtMs = new Date(trade.created_at).getTime();
  const expiresAtMs = createdAtMs + trade.expiry_time * 1000;
  return Math.max(0, expiresAtMs - getServerTime());
}

/** Format countdown ms to human-readable string */
export function formatTradeCountdown(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.ceil(ms / 1000);
  if (totalSec >= 3600) {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export interface ExpiryOption {
  label: string;
  value: number;
}

const expiryOptions: ExpiryOption[] = [
  { label: '5 sec', value: 5 },
  { label: '30 sec', value: 30 },
  { label: '1 min', value: 60 },
  { label: '5 min', value: 300 },
  { label: '15 min', value: 900 },
  { label: '1 hour', value: 3600 },
];

interface TradingContextType {
  markets: Market[];
  selectedMarket: Market | null;
  trades: Trade[];
  isDemo: boolean;
  expiryOptions: ExpiryOption[];
  selectedExpiry: ExpiryOption;
  isLoading: boolean;
  setSelectedMarket: (market: Market) => void;
  setIsDemo: (isDemo: boolean) => void;
  setSelectedExpiry: (expiry: ExpiryOption) => void;
  placeTrade: (amount: number, direction: 'call' | 'put') => Promise<void>;
  getOpenTrades: () => Trade[];
  getClosedTrades: () => Trade[];
  refreshTrades: () => Promise<Trade[]>;
}

const TradingContext = createContext<TradingContextType | undefined>(undefined);

export const TradingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // CRITICAL: All hooks must be called unconditionally and in the same order every render
  // Query hooks first (they use internal hooks)
  const { data: otcSettings } = useOTCSettings();
  
  // Context hooks
  const { user, wallet, updateBalance, refreshWallet } = useAuth();
  const { isDemo, setIsDemo } = useDemoMode();
  
  // State hooks
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [selectedExpiry, setSelectedExpiry] = useState<ExpiryOption>(expiryOptions[2]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Refs
  const basePricesRef = useRef<Record<string, number>>({});
  const placeTradeLockRef = useRef(false);
  const placeTradeCooldownUntilRef = useRef(0);
  const lastPlaceTradeAtRef = useRef(0);

  // Handle real-time price updates from WebSocket
  const handlePriceUpdate = useCallback((update: { symbol: string; price: number }) => {
    setMarkets(prevMarkets => 
      prevMarkets.map(market => {
        if (market.symbol === update.symbol) {
          // Store base price for change calculation
          if (!basePricesRef.current[market.symbol]) {
            basePricesRef.current[market.symbol] = market.current_price;
          }
          const basePrice = basePricesRef.current[market.symbol];
          const change24h = ((update.price - basePrice) / basePrice) * 100;
          
          return {
            ...market,
            current_price: update.price,
            change_24h: change24h,
          };
        }
        return market;
      })
    );
  }, []);

  // Handle real-time forex price updates
  const handleForexPriceUpdate = useCallback((update: { symbol: string; price: number }) => {
    setMarkets(prevMarkets => 
      prevMarkets.map(market => {
        if (market.symbol === update.symbol) {
          if (!basePricesRef.current[market.symbol]) {
            basePricesRef.current[market.symbol] = market.current_price;
          }
          const basePrice = basePricesRef.current[market.symbol];
          const change24h = ((update.price - basePrice) / basePrice) * 100;
          
          return {
            ...market,
            current_price: update.price,
            change_24h: change24h,
          };
        }
        return market;
      })
    );
  }, []);

  // Memoize symbol arrays to prevent hook order issues
  // These must be stable references to avoid conditional hook calls
  const cryptoSymbols = React.useMemo(() => 
    markets.filter(m => m.type === 'crypto').map(m => m.symbol),
    [markets]
  );

  const forexSymbols = React.useMemo(() => 
    markets.filter(m => m.type === 'forex').map(m => m.symbol),
    [markets]
  );

  const otcMarkets = React.useMemo(() => 
    markets.filter(m => m.type === 'otc').map(m => ({ symbol: m.symbol, current_price: m.current_price })),
    [markets]
  );

  // Connect to WebSocket for real-time crypto prices
  // IMPORTANT: Hooks must always be called unconditionally
  useWebSocketPrices({
    symbols: cryptoSymbols,
    onPriceUpdate: handlePriceUpdate,
    enabled: cryptoSymbols.length > 0,
    pollIntervalMs: 10000, // Trading screen: 10s (was 5s) - candle-server handles chart updates
  });

  // Connect to Forex rates API for real-time forex prices
  useForexRates({
    symbols: forexSymbols,
    onPriceUpdate: handleForexPriceUpdate,
    enabled: forexSymbols.length > 0,
  });

  // Connect to OTC price engine for simulated prices
  // Pass settings from parent to avoid hook order issues in useOTCMarketPrices
  useOTCMarketPrices({
    markets: otcMarkets,
    onPriceUpdate: handlePriceUpdate,
    enabled: otcMarkets.length > 0,
    settings: otcSettings,
  });

  // Fetch markets from database
  useEffect(() => {
    const fetchMarkets = async () => {
      try {
        const { data, error } = await supabase
          .from('markets')
          .select('*')
          .eq('is_active', true)
          .order('symbol');

        if (error) throw error;
        
        const formattedMarkets: Market[] = (data || []).map(m => ({
          id: m.id,
          symbol: m.symbol,
          name: m.name,
          type: m.type as 'forex' | 'crypto' | 'otc',
          current_price: Number(m.current_price),
          change_24h: Number(m.change_24h),
          profit_percentage: Number(m.profit_percentage),
          is_active: m.is_active,
          icon: m.icon,
        }));
        
        setMarkets(formattedMarkets);
        if (formattedMarkets.length > 0 && !selectedMarket) {
          const btc = formattedMarkets.find(m => m.symbol === 'BTC/USDT');
          setSelectedMarket(btc || formattedMarkets[0]);
        }
      } catch (error) {
        console.error('Error fetching markets:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMarkets();
  }, []);

  // Close expired trades on the server - with failure tracking and dedup lock
  // ONLY called for real trades now - demo trades are settled client-side
  const closeExpiredFailCountRef = useRef(0);
  const closeExpiredLockRef = useRef(false);
  const lastCloseCallRef = useRef(0);
  
  const closeExpiredTrades = async (force = false) => {
    if (closeExpiredFailCountRef.current >= 8) return;
    if (closeExpiredLockRef.current) return;
    const now = Date.now();
    const minGap = force ? 1500 : 5000;
    if (now - lastCloseCallRef.current < minGap) return;
    
    // Skip if only demo open trades exist — no need for server call
    const hasRealOpenTrades = trades.some(t => t.status === 'open' && !t.is_demo && !t.id.startsWith('pending-'));
    if (!hasRealOpenTrades) return;
    
    closeExpiredLockRef.current = true;
    lastCloseCallRef.current = now;
    
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/close-expired-trades`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      
      if (response.ok) {
        closeExpiredFailCountRef.current = 0;
      } else if (response.status === 429) {
        const retryData = await response.json().catch(() => ({ retry_after: 5 }));
        const retryAfterMs = (retryData.retry_after || 5) * 1000;
        lastCloseCallRef.current = Date.now() + retryAfterMs - 5000;
        closeExpiredFailCountRef.current += 2;
      } else {
        closeExpiredFailCountRef.current++;
      }
    } catch (error) {
      closeExpiredFailCountRef.current++;
    } finally {
      closeExpiredLockRef.current = false;
    }
  };

  // ===================== CLIENT-SIDE DEMO SETTLEMENT =====================
  const demoSettleTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const settleDemoTrade = useCallback(async (trade: Trade) => {
    if (!user || !selectedMarket) return;
    
    // Get exit price from current market price or OTC store
    let exitPrice = 0;
    const chartPrice = otcPriceStore.getPrice(trade.market_symbol);
    if (chartPrice && chartPrice > 0) {
      exitPrice = chartPrice;
    } else {
      const market = markets.find(m => m.symbol === trade.market_symbol);
      exitPrice = market?.current_price || trade.entry_price;
    }

    // Determine win/loss
    const isCall = trade.direction === 'call';
    const won = isCall ? exitPrice > trade.entry_price : exitPrice < trade.entry_price;
    const isTie = exitPrice === trade.entry_price;
    
    const status: 'won' | 'lost' | 'refund' = isTie ? 'refund' : won ? 'won' : 'lost';
    const profitPercentage = markets.find(m => m.symbol === trade.market_symbol)?.profit_percentage || 85;
    
    let profit = 0;
    if (status === 'won') {
      profit = trade.amount * (profitPercentage / 100);
    } else if (status === 'lost') {
      profit = -trade.amount;
    } else {
      profit = 0; // refund
    }

    const closedAt = new Date().toISOString();

    // Update trade in local state immediately
    setTrades(prev => prev.map(t => {
      if (t.id !== trade.id) return t;
      return { ...t, status, exit_price: exitPrice, profit, closed_at: closedAt };
    }));

    // Credit wallet: won = amount + profit, refund = amount back, lost = nothing
    const creditAmount = status === 'won' ? trade.amount + profit : status === 'refund' ? trade.amount : 0;
    if (creditAmount > 0) {
      updateBalance(creditAmount, true);
    }

    // Persist to DB in background (non-blocking)
    try {
      await supabase
        .from('trades')
        .update({ 
          status, 
          exit_price: exitPrice, 
          profit, 
          closed_at: closedAt 
        })
        .eq('id', trade.id);
      
      // Also update wallet in DB
      if (creditAmount > 0) {
        await supabase.rpc('increment_wallet_balance', {
          p_user_id: user.id,
          p_column: 'demo_balance',
          p_amount: creditAmount,
        });
      }
    } catch (err) {
      console.error('[Demo Settlement] DB update failed:', err);
    }
  }, [user, markets, updateBalance]);

  // Schedule demo trade settlements
  useEffect(() => {
    const demoOpenTrades = trades.filter(t => 
      t.status === 'open' && t.is_demo && !t.id.startsWith('pending-')
    );

    // Clear timeouts for trades no longer open
    for (const [tradeId, timeout] of demoSettleTimeoutsRef.current.entries()) {
      if (!demoOpenTrades.find(t => t.id === tradeId)) {
        clearTimeout(timeout);
        demoSettleTimeoutsRef.current.delete(tradeId);
      }
    }

    // Schedule new settlements
    for (const trade of demoOpenTrades) {
      if (demoSettleTimeoutsRef.current.has(trade.id)) continue;
      
      const createdAtMs = new Date(trade.created_at).getTime();
      const expiresAtMs = createdAtMs + trade.expiry_time * 1000;
      // Use getServerTime() to match server-issued created_at timestamps
      const nowMs = getServerTime();
      const delayMs = Math.max(500, expiresAtMs - nowMs + 200);
      
      console.log(`[Demo Settle] Trade ${trade.id.slice(0,8)} expiry=${trade.expiry_time}s delay=${Math.round(delayMs/1000)}s`);
      
      const timeout = setTimeout(() => {
        settleDemoTrade(trade);
        demoSettleTimeoutsRef.current.delete(trade.id);
      }, delayMs);
      
      demoSettleTimeoutsRef.current.set(trade.id, timeout);
    }

    return () => {
      // Only cleanup on unmount
    };
  }, [trades, settleDemoTrade]);

  // Fetch user trades and return them - only update state when data changes
  const tradesHashRef = useRef('');
  
  const fetchTrades = async (): Promise<Trade[]> => {
    if (!user) return [];
    
    try {
      const { data, error } = await supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      
      const formattedTrades: Trade[] = (data || []).map(t => ({
        id: t.id,
        user_id: t.user_id,
        market_id: t.market_id,
        market_symbol: t.market_symbol,
        amount: Number(t.amount),
        direction: t.direction as 'call' | 'put',
        entry_price: Number(t.entry_price),
        exit_price: t.exit_price ? Number(t.exit_price) : undefined,
        expiry_time: t.expiry_time,
        status: t.status as 'open' | 'won' | 'lost' | 'refund',
        profit: t.profit ? Number(t.profit) : undefined,
        is_demo: t.is_demo,
        created_at: t.created_at,
        closed_at: t.closed_at || undefined,
      }));
      
      const newHash = JSON.stringify(formattedTrades.map(t => `${t.id}:${t.status}:${t.profit}`));
      if (newHash !== tradesHashRef.current) {
        tradesHashRef.current = newHash;
        setTrades(formattedTrades);
      }
      return formattedTrades;
    } catch (error) {
      console.error('Error fetching trades:', error);
      return [];
    }
  };

  // Track if we have open trades
  const hasOpenTradesRef = useRef(false);
  useEffect(() => {
    hasOpenTradesRef.current = trades.some(t => t.status === 'open');
  }, [trades]);

  // ===================== REALTIME SUBSCRIPTION =====================
  // Subscribe to trade updates via Supabase Realtime for instant settlement
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`trades-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'trades',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as any;
          if (!updated) return;

          // Update the specific trade in state immediately
          setTrades(prev => prev.map(t => {
            if (t.id !== updated.id) return t;
            return {
              ...t,
              status: updated.status as 'open' | 'won' | 'lost' | 'refund',
              exit_price: updated.exit_price ? Number(updated.exit_price) : undefined,
              profit: updated.profit ? Number(updated.profit) : undefined,
              closed_at: updated.closed_at || undefined,
            };
          }));

          // If trade settled, refresh wallet
          if (updated.status !== 'open') {
            refreshWallet().catch(() => {});
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Immediate settlement: schedule close-expired-trades at expiry time
  const immediateSettleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  useEffect(() => {
    if (immediateSettleTimeoutRef.current) {
      clearTimeout(immediateSettleTimeoutRef.current);
      immediateSettleTimeoutRef.current = null;
    }

    // Only schedule server settlement for REAL open trades (demo handled client-side)
    const openTrades = trades.filter(t => t.status === 'open' && !t.is_demo && !t.id.startsWith('pending-'));
    if (openTrades.length === 0 || !user) return;

    const now = Date.now();
    let soonestMs = Infinity;
    
    for (const trade of openTrades) {
      const createdAtMs = new Date(trade.created_at).getTime();
      const expiresAtMs = createdAtMs + trade.expiry_time * 1000;
      const remainingMs = expiresAtMs - now;
      if (remainingMs < soonestMs) soonestMs = remainingMs;
    }

    // Quick settlement with rate-limit safety
    const buffer = 200;
    const delayMs = Math.max(200, soonestMs + buffer);
    
    if (delayMs < 60000) {
      immediateSettleTimeoutRef.current = setTimeout(async () => {
        await closeExpiredTrades(true);
        await new Promise(r => setTimeout(r, 400));
        const latestTrades = await fetchTrades();
        const stillOpen = latestTrades.some(t => 
          t.status === 'open' && !t.id.startsWith('pending-') &&
          (new Date(t.created_at).getTime() + t.expiry_time * 1000) < Date.now()
        );
        if (stillOpen) {
          // One retry after short delay
          await new Promise(r => setTimeout(r, 2000));
          await closeExpiredTrades(true);
          await fetchTrades();
        }
        refreshWallet().catch(() => {});
      }, delayMs);
    }

    return () => {
      if (immediateSettleTimeoutRef.current) {
        clearTimeout(immediateSettleTimeoutRef.current);
        immediateSettleTimeoutRef.current = null;
      }
    };
  }, [trades, user]);

  // Polling fallback - ONLY when there are open trades (Realtime is primary)
  const pollIntervalRef = useRef(15000);
  
  useEffect(() => {
    if (!user) return;
    
    let timeoutId: ReturnType<typeof setTimeout>;
    let mounted = true;
    
    const poll = async () => {
      // Skip polling entirely if no open trades - massive cost saver
      const currentlyHasOpen = hasOpenTradesRef.current;
      
      if (currentlyHasOpen) {
        await closeExpiredTrades();
        const latestTrades = await fetchTrades();
        
        const stillHasOpen = latestTrades.some(t => t.status === 'open');
        if (!stillHasOpen) {
          await refreshWallet();
        }
      }
      
      if (closeExpiredFailCountRef.current > 0) {
        pollIntervalRef.current = Math.min(60000, 15000 + closeExpiredFailCountRef.current * 5000);
      } else {
        // 15s when open trades, 45s idle check - immediate settlement handles expiry precisely
        pollIntervalRef.current = hasOpenTradesRef.current ? 15000 : 45000;
      }
      
      if (mounted) {
        timeoutId = setTimeout(poll, pollIntervalRef.current);
      }
    };
    
    // Initial fetch to load trades
    const initialDelay = setTimeout(() => {
      if (mounted) {
        fetchTrades().then(() => poll());
      }
    }, 2000);
    
    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      clearTimeout(initialDelay);
    };
  }, [user]);

  // Note: Forex prices now come from useForexRates hook (real API data)
  // No manual simulation needed - hook handles polling and tick simulation

  // Keep selected market in sync; fallback if previous market was removed
  const selectedMarketIdRef = useRef<string | null>(null);
  selectedMarketIdRef.current = selectedMarket?.id ?? null;

  useEffect(() => {
    if (markets.length === 0) return;

    const currentId = selectedMarketIdRef.current;

    if (!currentId) {
      const btc = markets.find(m => m.symbol === 'BTC/USDT');
      setSelectedMarket(btc || markets[0]);
      return;
    }

    const updated = markets.find(m => m.id === currentId);
    if (updated) {
      // Only update if price actually changed to avoid unnecessary renders
      setSelectedMarket(prev => {
        if (!prev) return updated;
        if (prev.current_price === updated.current_price && prev.change_24h === updated.change_24h) return prev;
        return updated;
      });
      return;
    }

    // Market was removed, fallback
    const btc = markets.find(m => m.symbol === 'BTC/USDT');
    setSelectedMarket(btc || markets[0]);
  }, [markets]);

  const placeTrade = async (amount: number, direction: 'call' | 'put') => {
    if (!selectedMarket || !user || !wallet) return;

    const now = Date.now();
    if (placeTradeLockRef.current) {
      throw new Error('Your previous trade is still processing. Please wait.');
    }

    if (now < placeTradeCooldownUntilRef.current) {
      const waitSeconds = Math.max(1, Math.ceil((placeTradeCooldownUntilRef.current - now) / 1000));
      throw new Error(`Please wait ${waitSeconds}s before placing another trade.`);
    }

    const minTradeGapMs = 500;
    const elapsed = now - lastPlaceTradeAtRef.current;
    if (lastPlaceTradeAtRef.current > 0 && elapsed < minTradeGapMs) {
      throw new Error('Too fast! Please wait a moment and try again.');
    }

    placeTradeLockRef.current = true;

    // Check balance locally first
    const balance = isDemo ? wallet.demo_balance : wallet.real_balance;
    if (amount > balance) {
      placeTradeLockRef.current = false;
      throw new Error('Insufficient balance');
    }

    lastPlaceTradeAtRef.current = now;

    // CRITICAL: Get the EXACT current price the user sees on the chart
    let entryPrice = selectedMarket.current_price;
    const chartPrice = otcPriceStore.getPrice(selectedMarket.symbol);
    if (chartPrice && chartPrice > 0) {
      entryPrice = chartPrice;
    }

    // ===================== DEMO: CLIENT-SIDE TRADE =====================
    if (isDemo) {
      try {
        // Deduct balance locally
        updateBalance(-amount, true);

        // Insert trade directly to DB (no Edge Function needed)
        const { data: tradeData, error: tradeError } = await supabase
          .from('trades')
          .insert({
            user_id: user.id,
            market_id: selectedMarket.id,
            market_symbol: selectedMarket.symbol,
            amount,
            direction,
            entry_price: entryPrice,
            expiry_time: selectedExpiry.value,
            is_demo: true,
            status: 'open',
          })
          .select()
          .single();

        if (tradeError) {
          updateBalance(amount, true);
          throw new Error(tradeError.message);
        }

        // Deduct from DB wallet atomically
        await supabase.rpc('deduct_trade_balance', {
          p_user_id: user.id,
          p_is_demo: true,
          p_amount: amount,
        }).then(({ error }) => {
          if (error) console.error('[Demo] Balance deduct RPC failed:', error);
        });

        const formattedTrade: Trade = {
          id: tradeData.id,
          user_id: tradeData.user_id,
          market_id: tradeData.market_id,
          market_symbol: tradeData.market_symbol,
          amount: Number(tradeData.amount),
          direction: tradeData.direction as 'call' | 'put',
          entry_price: Number(tradeData.entry_price),
          expiry_time: tradeData.expiry_time,
          status: 'open',
          is_demo: true,
          created_at: tradeData.created_at,
        };

        setTrades(prev => [formattedTrade, ...prev]);
        console.log(`[Demo Trade] Entry: $${entryPrice} (${selectedMarket.symbol})`);
      } catch (error) {
        console.error('Error placing demo trade:', error);
        throw error;
      } finally {
        placeTradeLockRef.current = false;
      }
      return;
    }

    // ===================== REAL: SERVER-SIDE TRADE =====================
    // OPTIMISTIC UI: Show trade immediately before server responds
    const optimisticTrade: Trade = {
      id: `pending-${Date.now()}`,
      user_id: user.id,
      market_id: selectedMarket.id,
      market_symbol: selectedMarket.symbol,
      amount,
      direction,
      entry_price: entryPrice,
      expiry_time: selectedExpiry.value,
      status: 'open',
      is_demo: false,
      created_at: new Date().toISOString(),
    };

    // Add optimistic trade + deduct balance locally INSTANTLY
    setTrades(prev => [optimisticTrade, ...prev]);
    updateBalance(-amount, false);

    try {
      // Get cached session token (this is fast - no network call)
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      
      if (!token) {
        // Rollback optimistic update
        setTrades(prev => prev.filter(t => t.id !== optimisticTrade.id));
        updateBalance(amount, false);
        throw new Error('Not authenticated');
      }

      console.log(`[Trade] Entry price: $${entryPrice} (${selectedMarket.type}, ${selectedMarket.symbol})`);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/place-trade`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            market_id: selectedMarket.id,
            market_symbol: selectedMarket.symbol,
            market_type: selectedMarket.type,
            amount,
            direction,
            expiry_time: selectedExpiry.value,
            is_demo: false,
            current_price: entryPrice,
          }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        // Rollback optimistic update
        setTrades(prev => prev.filter(t => t.id !== optimisticTrade.id));
        updateBalance(amount, false);

        if (response.status === 429) {
          const retryAfterSeconds = Number(result?.retry_after ?? response.headers.get('Retry-After') ?? 0);
          if (retryAfterSeconds > 0) {
            placeTradeCooldownUntilRef.current = Date.now() + retryAfterSeconds * 1000;
            throw new Error(`Too many requests. Please wait ${retryAfterSeconds}s.`);
          }
          throw new Error('Too many requests. Please wait a moment and try again.');
        }

        throw new Error(result.error || 'Failed to place trade');
      }

      // Replace optimistic trade with real server trade
      const formattedTrade: Trade = {
        id: result.trade.id,
        user_id: result.trade.user_id,
        market_id: result.trade.market_id,
        market_symbol: result.trade.market_symbol,
        amount: Number(result.trade.amount),
        direction: result.trade.direction as 'call' | 'put',
        entry_price: Number(result.trade.entry_price),
        expiry_time: result.trade.expiry_time,
        status: result.trade.status as 'open' | 'won' | 'lost' | 'refund',
        is_demo: result.trade.is_demo,
        created_at: result.trade.created_at,
      };

      setTrades(prev => prev.map(t => t.id === optimisticTrade.id ? formattedTrade : t));

    } catch (error) {
      console.error('Error placing trade:', error);
      throw error;
    } finally {
      placeTradeLockRef.current = false;
    }
  };

  const getOpenTrades = () => trades.filter(t => t.status === 'open');
  const getClosedTrades = () => trades.filter(t => t.status !== 'open');
  const refreshTrades = fetchTrades;

  const contextValue = React.useMemo(() => ({
    markets,
    selectedMarket,
    trades,
    isDemo,
    expiryOptions,
    selectedExpiry,
    isLoading,
    setSelectedMarket,
    setIsDemo,
    setSelectedExpiry,
    placeTrade,
    getOpenTrades,
    getClosedTrades,
    refreshTrades,
  }), [markets, selectedMarket, trades, isDemo, selectedExpiry, isLoading, wallet, user]);

  return (
    <TradingContext.Provider value={contextValue}>
      {children}
    </TradingContext.Provider>
  );
};

export const useTrading = () => {
  const context = useContext(TradingContext);
  if (!context) {
    throw new Error('useTrading must be used within a TradingProvider');
  }
  return context;
};
