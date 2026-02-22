import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { useDemoMode } from './DemoModeContext';
import { useWebSocketPrices } from '@/hooks/useWebSocketPrices';
import { useForexRates } from '@/hooks/useForexRates';
import { useOTCMarketPrices } from '@/hooks/useOTCMarketPrices';
import { useOTCSettings } from '@/hooks/useOTCSettings';
import { otcPriceStore } from '@/stores/otcPriceStore';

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
  expiry_time: number;
  status: 'open' | 'won' | 'lost' | 'refund';
  profit?: number;
  is_demo: boolean;
  created_at: string;
  closed_at?: string;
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
  const closeExpiredFailCountRef = useRef(0);
  const closeExpiredLockRef = useRef(false);
  const lastCloseCallRef = useRef(0);
  
  const closeExpiredTrades = async (force = false) => {
    // Skip if too many consecutive failures (will reset on success)
    if (closeExpiredFailCountRef.current >= 8) return;
    // Dedup: skip if already in-flight
    if (closeExpiredLockRef.current) return;
    // Throttle: minimum 5s between calls, 3s if forced
    const now = Date.now();
    const minGap = force ? 3000 : 5000;
    if (now - lastCloseCallRef.current < minGap) return;
    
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
        // Rate limited - extract retry_after and back off
        const retryData = await response.json().catch(() => ({ retry_after: 5 }));
        const retryAfterMs = (retryData.retry_after || 5) * 1000;
        // Push lastCloseCallRef forward to respect retry_after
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
      
      // Only update state if trades actually changed - prevents unnecessary re-renders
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

  // Track if we have open trades - used to prevent wallet refresh during active trades
  const hasOpenTradesRef = useRef(false);
  
  // Update ref when trades change
  useEffect(() => {
    hasOpenTradesRef.current = trades.some(t => t.status === 'open');
  }, [trades]);

  // Close expired trades and fetch updated trades on mount and periodically
  const pollIntervalRef = useRef(5000); // Start at 5s
  const immediateSettleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Immediate settlement: when open trades exist, calculate when the soonest one expires
  // and trigger close-expired-trades RIGHT at that moment instead of waiting for next poll
  useEffect(() => {
    if (immediateSettleTimeoutRef.current) {
      clearTimeout(immediateSettleTimeoutRef.current);
      immediateSettleTimeoutRef.current = null;
    }

    const openTrades = trades.filter(t => t.status === 'open');
    if (openTrades.length === 0 || !user) return;

    // Find the soonest expiring trade
    const now = Date.now();
    let soonestMs = Infinity;
    
    for (const trade of openTrades) {
      const createdAt = new Date(trade.created_at).getTime();
      const expiresAt = createdAt + trade.expiry_time * 1000;
      const remainingMs = expiresAt - now;
      if (remainingMs < soonestMs) {
        soonestMs = remainingMs;
      }
    }

    // Shorter buffer for short trades (5s), normal for longer trades
    const buffer = soonestMs <= 5000 ? 500 : 800;
    const delayMs = Math.max(500, soonestMs + buffer);
    
    // Only set immediate settle if it's within 60 seconds
    if (delayMs < 60000) {
      immediateSettleTimeoutRef.current = setTimeout(async () => {
        // Try up to 2 times with adequate gaps to avoid rate limiting
        for (let attempt = 0; attempt < 2; attempt++) {
          await closeExpiredTrades(true);
          const latestTrades = await fetchTrades();
          const stillOpen = latestTrades.some(t => t.status === 'open' && 
            (new Date(t.created_at).getTime() + t.expiry_time * 1000) < Date.now()
          );
          if (!stillOpen) {
            refreshWallet().catch(() => {});
            return;
          }
          if (attempt < 1) {
            await new Promise(r => setTimeout(r, 3000));
          }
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

  useEffect(() => {
    if (!user) return;
    
    let timeoutId: ReturnType<typeof setTimeout>;
    let mounted = true;
    
    const poll = async () => {
      await closeExpiredTrades();
      const latestTrades = await fetchTrades();
      
      // CRITICAL: Only refresh wallet if NO open trades exist
      const currentlyHasOpenTrades = latestTrades.some(t => t.status === 'open');
      if (!currentlyHasOpenTrades) {
        await refreshWallet();
      }
      
      // If we've been rate limited, back off aggressively
      if (closeExpiredFailCountRef.current > 0) {
        pollIntervalRef.current = Math.min(60000, 5000 + closeExpiredFailCountRef.current * 5000);
      } else {
        pollIntervalRef.current = hasOpenTradesRef.current ? 5000 : 12000;
      }
      
      if (mounted) {
        timeoutId = setTimeout(poll, pollIntervalRef.current);
      }
    };
    
    // Initial load with small delay to avoid burst with other tabs
    const initialDelay = setTimeout(() => {
      if (mounted) poll();
    }, 1000);
    
    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      clearTimeout(initialDelay);
    };
  }, [user]); // Only depend on user

  // Note: Forex prices now come from useForexRates hook (real API data)
  // No manual simulation needed - hook handles polling and tick simulation

  // Update selected market price
  useEffect(() => {
    if (selectedMarket) {
      const updated = markets.find(m => m.id === selectedMarket.id);
      if (updated) {
        setSelectedMarket(updated);
      }
    }
  }, [markets]);

  const placeTrade = async (amount: number, direction: 'call' | 'put') => {
    if (!selectedMarket || !user || !wallet) return;

    // Check balance locally first
    const balance = isDemo ? wallet.demo_balance : wallet.real_balance;
    if (amount > balance) {
      throw new Error('Insufficient balance');
    }

    try {
      // Get session token
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      
      if (!token) {
        throw new Error('Not authenticated');
      }

      // CRITICAL: Get the EXACT current tick price for OTC/Forex markets
      // This ensures entry price matches what's displayed on the chart
      // Priority: 1. otcPriceStore (real-time tick) 2. market.current_price (fallback)
      let entryPrice = selectedMarket.current_price;
      
      const isOTCOrForex = selectedMarket.type === 'otc' || selectedMarket.type === 'forex';
      if (isOTCOrForex) {
        const liveTickPrice = otcPriceStore.getPrice(selectedMarket.symbol);
        // Use a generous 5 second freshness window - the chart updates every 150-500ms
        // so prices should always be fresh during normal operation
        const isFresh = otcPriceStore.isPriceFresh(selectedMarket.symbol, 5000);
        const staleAge = otcPriceStore.getLastUpdateAge(selectedMarket.symbol);
        
        console.log(`[Trade] OTC Price Debug - Symbol: ${selectedMarket.symbol}`);
        console.log(`[Trade] Store: $${liveTickPrice?.toFixed(6)}, Age: ${staleAge}ms, Fresh: ${isFresh}`);
        console.log(`[Trade] Market fallback: $${selectedMarket.current_price}`);
        
        // ALWAYS prefer the store price if it exists - even if slightly stale
        // This is the tick price from the chart which is what the user sees
        if (liveTickPrice && liveTickPrice > 0) {
          entryPrice = liveTickPrice;
          console.log(`[Trade] ✓ Using OTC store tick price: $${liveTickPrice.toFixed(6)}`);
        } else {
          // Only use market price if store has no price at all
          console.log(`[Trade] ⚠ No store price, using market fallback: $${entryPrice}`);
        }
      }

      // Call Edge Function for trade placement with accurate pricing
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
            is_demo: isDemo,
            // Send the exact live tick price for OTC/Forex
            current_price: entryPrice,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to place trade');
      }

      // Format the trade from response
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

      // Add trade to state first
      setTrades(prev => [formattedTrade, ...prev]);

      // Refresh wallet in background - don't let failure break trade flow
      refreshWallet().catch(() => {});

      console.log(`Trade placed with entry price: $${result.entry_price}, new balance: $${result.new_balance}`);

    } catch (error) {
      console.error('Error placing trade:', error);
      throw error;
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
  }), [markets, selectedMarket, trades, isDemo, selectedExpiry, isLoading]);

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
