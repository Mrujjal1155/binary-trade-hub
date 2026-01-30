import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { useWebSocketPrices } from '@/hooks/useWebSocketPrices';
import { useForexRates } from '@/hooks/useForexRates';

// Fetch live price from Binance API for accurate entry price
const fetchLivePriceFromBinance = async (symbol: string): Promise<number | null> => {
  try {
    // Convert symbol format: BTC/USDT -> BTCUSDT
    const binanceSymbol = symbol.replace('/', '');
    const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${binanceSymbol}`);
    if (!response.ok) return null;
    const data = await response.json();
    return parseFloat(data.price);
  } catch (error) {
    console.error('Error fetching Binance price:', error);
    return null;
  }
};


export interface Market {
  id: string;
  symbol: string;
  name: string;
  type: 'forex' | 'crypto';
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
  refreshTrades: () => Promise<void>;
}

const TradingContext = createContext<TradingContextType | undefined>(undefined);

export const TradingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, wallet, updateBalance, refreshWallet } = useAuth();
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isDemo, setIsDemo] = useState(true);
  const [selectedExpiry, setSelectedExpiry] = useState<ExpiryOption>(expiryOptions[2]);
  const [isLoading, setIsLoading] = useState(true);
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

  // Get crypto symbols for WebSocket
  const cryptoSymbols = markets
    .filter(m => m.type === 'crypto')
    .map(m => m.symbol);

  // Get forex symbols for polling
  const forexSymbols = markets
    .filter(m => m.type === 'forex')
    .map(m => m.symbol);

  // Connect to WebSocket for real-time crypto prices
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
          type: m.type as 'forex' | 'crypto',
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

  // Close expired trades on the server
  const closeExpiredTrades = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/close-expired-trades`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );
      
      if (!response.ok) {
        console.error('Failed to close expired trades:', await response.text());
      }
    } catch (error) {
      console.error('Error calling close-expired-trades:', error);
    }
  };

  // Fetch user trades
  const fetchTrades = async () => {
    if (!user) return;
    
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
      
      setTrades(formattedTrades);
    } catch (error) {
      console.error('Error fetching trades:', error);
    }
  };

  // Close expired trades and fetch updated trades on mount and periodically
  useEffect(() => {
    if (user) {
      // Close any expired trades first, then fetch
      closeExpiredTrades().then(() => {
        fetchTrades();
        refreshWallet(); // Sync wallet after trade resolution
      });
      
      // Poll every 3 seconds to check for expired trades and refresh
      const interval = setInterval(async () => {
        await closeExpiredTrades();
        const latestTrades = await fetchTrades();
        
        // Check if there are any open trades - if so, don't refresh wallet
        // This prevents balance flicker during active trades
        const hasOpenTrades = trades.some(t => t.status === 'open');
        if (!hasOpenTrades) {
          await refreshWallet();
        }
      }, 3000);
      
      return () => clearInterval(interval);
    }
  }, [user, trades]);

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

    // Check balance
    const balance = isDemo ? wallet.demo_balance : wallet.real_balance;
    if (amount > balance) {
      throw new Error('Insufficient balance');
    }

    const balanceColumn = isDemo ? 'demo_balance' : 'real_balance';
    const newBalance = balance - amount;

    try {
      // For crypto pairs, fetch live price from Binance API for accurate entry price
      let entryPrice = selectedMarket.current_price;
      if (selectedMarket.type === 'crypto') {
        const livePrice = await fetchLivePriceFromBinance(selectedMarket.symbol);
        if (livePrice) {
          entryPrice = livePrice;
          console.log(`Using live Binance price for ${selectedMarket.symbol}: $${livePrice}`);
        } else {
          console.warn(`Failed to fetch live price, using cached price: $${entryPrice}`);
        }
      }

      // First, deduct balance from database immediately
      const { error: walletError } = await supabase
        .from('wallets')
        .update({ 
          [balanceColumn]: newBalance,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (walletError) {
        console.error('Error deducting balance:', walletError);
        throw new Error('Failed to deduct balance');
      }

      // Update local state immediately after successful DB update
      updateBalance(-amount, isDemo);

      const newTrade = {
        user_id: user.id,
        market_id: selectedMarket.id,
        market_symbol: selectedMarket.symbol,
        amount,
        direction,
        entry_price: entryPrice,
        expiry_time: selectedExpiry.value,
        status: 'open' as const,
        is_demo: isDemo,
      };

      // Then create the trade
      const { data, error } = await supabase
        .from('trades')
        .insert(newTrade)
        .select()
        .single();

      if (error) {
        // Rollback balance if trade creation fails
        await supabase
          .from('wallets')
          .update({ 
            [balanceColumn]: balance,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);
        updateBalance(amount, isDemo); // Restore local state
        throw error;
      }

      // Format the trade
      const formattedTrade: Trade = {
        id: data.id,
        user_id: data.user_id,
        market_id: data.market_id,
        market_symbol: data.market_symbol,
        amount: Number(data.amount),
        direction: data.direction as 'call' | 'put',
        entry_price: Number(data.entry_price),
        expiry_time: data.expiry_time,
        status: data.status as 'open' | 'won' | 'lost' | 'refund',
        is_demo: data.is_demo,
        created_at: data.created_at,
      };

      setTrades(prev => [formattedTrade, ...prev]);

      // Trade resolution is handled server-side by close_expired_trades function
      // The polling mechanism (every 3 seconds) will pick up the result

    } catch (error) {
      console.error('Error placing trade:', error);
      throw error;
    }
  };

  const getOpenTrades = () => trades.filter(t => t.status === 'open');
  const getClosedTrades = () => trades.filter(t => t.status !== 'open');
  const refreshTrades = fetchTrades;

  return (
    <TradingContext.Provider value={{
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
    }}>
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
