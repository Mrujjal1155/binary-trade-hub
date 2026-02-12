import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { useWebSocketPrices } from '@/hooks/useWebSocketPrices';
import { useForexRates } from '@/hooks/useForexRates';
import { useOTCMarketPrices } from '@/hooks/useOTCMarketPrices';
import { otcPriceStore } from '@/stores/otcPriceStore';
import { toast } from 'sonner';

export interface TournamentMarket {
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

export interface TournamentTrade {
  id: string;
  user_id: string;
  tournament_id: string;
  participant_id: string;
  market_symbol: string;
  amount: number;
  direction: 'call' | 'put';
  entry_price: number;
  exit_price?: number;
  expiry_time: number;
  status: 'open' | 'won' | 'lost';
  profit?: number;
  created_at: string;
  closed_at?: string;
}

export interface TournamentInfo {
  id: string;
  name: string;
  status: string;
  fixed_payout_percentage: number;
  allowed_assets: string[] | null;
  allowed_expiry_times: number[] | null;
  initial_balance: number;
  start_time: string;
  end_time: string;
}

export interface ParticipantInfo {
  id: string;
  tournament_balance: number;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  total_profit: number;
  current_rank: number | null;
}

export interface ExpiryOption {
  label: string;
  value: number;
}

const defaultExpiryOptions: ExpiryOption[] = [
  { label: '30 sec', value: 30 },
  { label: '1 min', value: 60 },
  { label: '5 min', value: 300 },
  { label: '15 min', value: 900 },
];

interface TournamentTradingContextType {
  tournament: TournamentInfo | null;
  participant: ParticipantInfo | null;
  markets: TournamentMarket[];
  selectedMarket: TournamentMarket | null;
  trades: TournamentTrade[];
  expiryOptions: ExpiryOption[];
  selectedExpiry: ExpiryOption;
  isLoading: boolean;
  tournamentBalance: number;
  setSelectedMarket: (market: TournamentMarket) => void;
  setSelectedExpiry: (expiry: ExpiryOption) => void;
  placeTournamentTrade: (amount: number, direction: 'call' | 'put') => Promise<void>;
  getOpenTrades: () => TournamentTrade[];
  getClosedTrades: () => TournamentTrade[];
  refreshData: () => Promise<void>;
}

const TournamentTradingContext = createContext<TournamentTradingContextType | undefined>(undefined);

interface TournamentTradingProviderProps {
  children: ReactNode;
  tournamentId: string;
}

export const TournamentTradingProvider: React.FC<TournamentTradingProviderProps> = ({ 
  children, 
  tournamentId 
}) => {
  const { user } = useAuth();
  const [tournament, setTournament] = useState<TournamentInfo | null>(null);
  const [participant, setParticipant] = useState<ParticipantInfo | null>(null);
  const [markets, setMarkets] = useState<TournamentMarket[]>([]);
  const [selectedMarket, setSelectedMarket] = useState<TournamentMarket | null>(null);
  const [trades, setTrades] = useState<TournamentTrade[]>([]);
  const [expiryOptions, setExpiryOptions] = useState<ExpiryOption[]>(defaultExpiryOptions);
  const [selectedExpiry, setSelectedExpiry] = useState<ExpiryOption>(defaultExpiryOptions[1]);
  const [isLoading, setIsLoading] = useState(true);
  const basePricesRef = useRef<Record<string, number>>({});

  // Handle real-time price updates
  const handlePriceUpdate = useCallback((update: { symbol: string; price: number }) => {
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

  // Get market symbols for price updates
  const cryptoSymbols = markets.filter(m => m.type === 'crypto').map(m => m.symbol);
  const forexSymbols = markets.filter(m => m.type === 'forex').map(m => m.symbol);
  const otcMarkets = markets.filter(m => m.type === 'otc').map(m => ({ 
    symbol: m.symbol, 
    current_price: m.current_price 
  }));

  // Connect to price feeds
  useWebSocketPrices({
    symbols: cryptoSymbols,
    onPriceUpdate: handlePriceUpdate,
    enabled: cryptoSymbols.length > 0,
  });

  useForexRates({
    symbols: forexSymbols,
    onPriceUpdate: handlePriceUpdate,
    enabled: forexSymbols.length > 0,
  });

  useOTCMarketPrices({
    markets: otcMarkets,
    onPriceUpdate: handlePriceUpdate,
    enabled: otcMarkets.length > 0,
  });

  // Fetch tournament info
  const fetchTournamentInfo = useCallback(async () => {
    if (!tournamentId) return;

    try {
      const { data, error } = await supabase
        .from('tournaments')
        .select('*')
        .eq('id', tournamentId)
        .single();

      if (error) throw error;
      
      setTournament({
        id: data.id,
        name: data.name,
        status: data.status,
        fixed_payout_percentage: data.fixed_payout_percentage,
        allowed_assets: data.allowed_assets,
        allowed_expiry_times: data.allowed_expiry_times,
        initial_balance: data.initial_balance,
        start_time: data.start_time,
        end_time: data.end_time,
      });

      // Set custom expiry options if defined
      if (data.allowed_expiry_times && data.allowed_expiry_times.length > 0) {
        const customOptions = data.allowed_expiry_times.map((seconds: number) => ({
          label: seconds < 60 ? `${seconds} sec` : 
                 seconds < 3600 ? `${Math.floor(seconds / 60)} min` : 
                 `${Math.floor(seconds / 3600)} hour`,
          value: seconds,
        }));
        setExpiryOptions(customOptions);
        setSelectedExpiry(customOptions[0]);
      }
    } catch (error) {
      console.error('Error fetching tournament:', error);
    }
  }, [tournamentId]);

  // Fetch participant info
  const fetchParticipantInfo = useCallback(async () => {
    if (!tournamentId || !user) return;

    try {
      const { data, error } = await supabase
        .from('tournament_participants')
        .select('*')
        .eq('tournament_id', tournamentId)
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      
      setParticipant({
        id: data.id,
        tournament_balance: Number(data.tournament_balance),
        total_trades: data.total_trades,
        winning_trades: data.winning_trades,
        losing_trades: data.losing_trades,
        total_profit: Number(data.total_profit),
        current_rank: data.current_rank,
      });
    } catch (error) {
      console.error('Error fetching participant:', error);
    }
  }, [tournamentId, user]);

  // Fetch allowed markets
  const fetchMarkets = useCallback(async () => {
    try {
      let query = supabase
        .from('markets')
        .select('*')
        .eq('is_active', true);

      // Filter by allowed assets if specified
      if (tournament?.allowed_assets && tournament.allowed_assets.length > 0) {
        query = query.in('symbol', tournament.allowed_assets);
      }

      const { data, error } = await query.order('symbol');

      if (error) throw error;
      
      const formattedMarkets: TournamentMarket[] = (data || []).map(m => ({
        id: m.id,
        symbol: m.symbol,
        name: m.name,
        type: m.type as 'forex' | 'crypto' | 'otc',
        current_price: Number(m.current_price),
        change_24h: Number(m.change_24h),
        // Use tournament's fixed payout percentage
        profit_percentage: tournament?.fixed_payout_percentage || Number(m.profit_percentage),
        is_active: m.is_active,
        icon: m.icon,
      }));
      
      setMarkets(formattedMarkets);
      if (formattedMarkets.length > 0 && !selectedMarket) {
        setSelectedMarket(formattedMarkets[0]);
      }
    } catch (error) {
      console.error('Error fetching markets:', error);
    }
  }, [tournament?.allowed_assets, tournament?.fixed_payout_percentage, selectedMarket]);

  // Fetch tournament trades
  const fetchTrades = useCallback(async () => {
    if (!tournamentId || !user) return;

    try {
      const { data, error } = await supabase
        .from('tournament_trades')
        .select('*')
        .eq('tournament_id', tournamentId)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      
      const formattedTrades: TournamentTrade[] = (data || []).map(t => ({
        id: t.id,
        user_id: t.user_id,
        tournament_id: t.tournament_id,
        participant_id: t.participant_id,
        market_symbol: t.market_symbol,
        amount: Number(t.amount),
        direction: t.direction as 'call' | 'put',
        entry_price: Number(t.entry_price),
        exit_price: t.exit_price ? Number(t.exit_price) : undefined,
        expiry_time: t.expiry_time,
        status: t.status as 'open' | 'won' | 'lost',
        profit: t.profit ? Number(t.profit) : undefined,
        created_at: t.created_at,
        closed_at: t.closed_at || undefined,
      }));
      
      setTrades(formattedTrades);
    } catch (error) {
      console.error('Error fetching tournament trades:', error);
    }
  }, [tournamentId, user]);

  // Close expired tournament trades via edge function
  const closeExpiredTrades = useCallback(async () => {
    if (!tournamentId || !user) return;

    try {
      // Check if there are any expired open trades locally first
      const now = Date.now();
      const hasExpired = trades.some(t => {
        if (t.status !== 'open') return false;
        const expiryTime = new Date(t.created_at).getTime() + (t.expiry_time * 1000);
        return now >= expiryTime;
      });

      if (!hasExpired) return;

      // Call edge function to close expired trades (handles price fetching server-side)
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      
      if (!token) return;

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(`${supabaseUrl}/functions/v1/close-tournament-trades`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const result = await response.json();
        if (result.closed > 0) {
          console.log(`[Tournament] Closed ${result.closed} expired trades via edge function`);
          // Refresh data after closing
          await fetchTrades();
          await fetchParticipantInfo();
        }
      }
    } catch (error) {
      console.error('Error closing expired tournament trades:', error);
    }
  }, [tournamentId, user, trades, fetchTrades, fetchParticipantInfo]);

  // Initialize data
  useEffect(() => {
    const initData = async () => {
      setIsLoading(true);
      await fetchTournamentInfo();
    };
    initData();
  }, [fetchTournamentInfo]);

  // Fetch markets after tournament info is loaded
  useEffect(() => {
    if (tournament) {
      fetchMarkets();
    }
  }, [tournament, fetchMarkets]);

  // Fetch participant and trades after markets are loaded
  useEffect(() => {
    if (user && tournament) {
      fetchParticipantInfo();
      fetchTrades();
      // Set loading false once we've attempted to fetch, even if markets are empty
      setIsLoading(false);
    }
  }, [user, tournament, fetchParticipantInfo, fetchTrades]);

  // Realtime subscription for instant updates
  useEffect(() => {
    if (!tournamentId || !user) return;

    const channel = supabase
      .channel(`tournament-trading-${tournamentId}-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tournament_trades',
          filter: `tournament_id=eq.${tournamentId}`,
        },
        (payload) => {
          console.log('[Realtime] Tournament trade update:', payload.eventType);
          // Immediately refresh trades and participant info
          fetchTrades();
          fetchParticipantInfo();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tournament_participants',
          filter: `tournament_id=eq.${tournamentId}`,
        },
        (payload) => {
          console.log('[Realtime] Participant update:', payload.eventType);
          fetchParticipantInfo();
        }
      )
      .subscribe((status) => {
        console.log('[Realtime] Tournament trading subscription:', status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tournamentId, user, fetchTrades, fetchParticipantInfo]);

  // Poll for trade expiry checks (backup for realtime) - every 3 seconds
  useEffect(() => {
    if (!user || !tournamentId) return;

    const interval = setInterval(async () => {
      await closeExpiredTrades();
    }, 3000);

    return () => clearInterval(interval);
  }, [user, tournamentId, closeExpiredTrades]);

  // Update selected market price
  useEffect(() => {
    if (selectedMarket) {
      const updated = markets.find(m => m.id === selectedMarket.id);
      if (updated) {
        setSelectedMarket(updated);
      }
    }
  }, [markets]);

  // Place tournament trade
  const placeTournamentTrade = async (amount: number, direction: 'call' | 'put') => {
    if (!selectedMarket || !user || !tournament || !participant) {
      throw new Error('Missing required data');
    }

    if (tournament.status !== 'active') {
      throw new Error('Tournament is not active');
    }

    if (amount > participant.tournament_balance) {
      throw new Error('Insufficient tournament balance');
    }

    // Get the exact current price
    let entryPrice = selectedMarket.current_price;
    if (selectedMarket.type === 'otc' || selectedMarket.type === 'forex') {
      const storePrice = otcPriceStore.getPrice(selectedMarket.symbol);
      if (storePrice && storePrice > 0) {
        entryPrice = storePrice;
      }
    }

    try {
      const { data, error } = await supabase.rpc('place_tournament_trade', {
        p_tournament_id: tournament.id,
        p_user_id: user.id,
        p_market_symbol: selectedMarket.symbol,
        p_amount: amount,
        p_direction: direction,
        p_entry_price: entryPrice,
        p_expiry_time: selectedExpiry.value,
      });

      if (error) throw error;

      // Refresh data
      await fetchTrades();
      await fetchParticipantInfo();

      // Schedule proactive settlement 500ms after expiry (like regular trading)
      setTimeout(() => {
        closeExpiredTrades();
      }, (selectedExpiry.value * 1000) + 500);

      console.log(`Tournament trade placed: ${data} | Entry: $${entryPrice} | Settlement in ${selectedExpiry.value}s`);
    } catch (error: any) {
      console.error('Error placing tournament trade:', error);
      throw new Error(error.message || 'Failed to place trade');
    }
  };

  const refreshData = async () => {
    await Promise.all([
      fetchTrades(),
      fetchParticipantInfo(),
    ]);
  };

  const getOpenTrades = () => trades.filter(t => t.status === 'open');
  const getClosedTrades = () => trades.filter(t => t.status !== 'open');

  return (
    <TournamentTradingContext.Provider value={{
      tournament,
      participant,
      markets,
      selectedMarket,
      trades,
      expiryOptions,
      selectedExpiry,
      isLoading,
      tournamentBalance: participant?.tournament_balance || 0,
      setSelectedMarket,
      setSelectedExpiry,
      placeTournamentTrade,
      getOpenTrades,
      getClosedTrades,
      refreshData,
    }}>
      {children}
    </TournamentTradingContext.Provider>
  );
};

export const useTournamentTrading = () => {
  const context = useContext(TournamentTradingContext);
  if (!context) {
    throw new Error('useTournamentTrading must be used within a TournamentTradingProvider');
  }
  return context;
};
