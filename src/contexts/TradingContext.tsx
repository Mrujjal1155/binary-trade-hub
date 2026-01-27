import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Market, Trade, ExpiryOption } from '@/types/trading';
import { allMarkets, expiryOptions, mockTrades } from '@/data/mockData';
import { useAuth } from './AuthContext';

interface TradingContextType {
  markets: Market[];
  selectedMarket: Market | null;
  trades: Trade[];
  isDemo: boolean;
  expiryOptions: ExpiryOption[];
  selectedExpiry: ExpiryOption;
  setSelectedMarket: (market: Market) => void;
  setIsDemo: (isDemo: boolean) => void;
  setSelectedExpiry: (expiry: ExpiryOption) => void;
  placeTrade: (amount: number, direction: 'call' | 'put') => void;
  getOpenTrades: () => Trade[];
  getClosedTrades: () => Trade[];
}

const TradingContext = createContext<TradingContextType | undefined>(undefined);

export const TradingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, updateBalance } = useAuth();
  const [markets, setMarkets] = useState<Market[]>(allMarkets);
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(allMarkets[5]); // BTC/USDT default
  const [trades, setTrades] = useState<Trade[]>(mockTrades);
  const [isDemo, setIsDemo] = useState(true);
  const [selectedExpiry, setSelectedExpiry] = useState<ExpiryOption>(expiryOptions[2]); // 1 min default

  // Simulate price updates
  useEffect(() => {
    const interval = setInterval(() => {
      setMarkets(prevMarkets => 
        prevMarkets.map(market => ({
          ...market,
          currentPrice: market.currentPrice * (1 + (Math.random() - 0.5) * 0.0002),
          change24h: market.change24h + (Math.random() - 0.5) * 0.01,
        }))
      );
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Update selected market price
  useEffect(() => {
    if (selectedMarket) {
      const updated = markets.find(m => m.id === selectedMarket.id);
      if (updated) {
        setSelectedMarket(updated);
      }
    }
  }, [markets]);

  const placeTrade = (amount: number, direction: 'call' | 'put') => {
    if (!selectedMarket || !user) return;

    const newTrade: Trade = {
      id: Date.now().toString(),
      userId: user.id,
      marketId: selectedMarket.id,
      marketSymbol: selectedMarket.symbol,
      amount,
      direction,
      entryPrice: selectedMarket.currentPrice,
      expiryTime: selectedExpiry.value,
      status: 'open',
      createdAt: new Date(),
      isDemo,
    };

    setTrades(prev => [newTrade, ...prev]);
    updateBalance(-amount, isDemo);

    // Simulate trade resolution
    setTimeout(() => {
      const won = Math.random() > 0.45; // Slight house edge
      const profit = won ? amount * (selectedMarket.profitPercentage / 100) : -amount;
      
      setTrades(prev => 
        prev.map(t => 
          t.id === newTrade.id 
            ? { 
                ...t, 
                status: won ? 'won' : 'lost', 
                exitPrice: selectedMarket.currentPrice,
                profit: won ? amount * (selectedMarket.profitPercentage / 100) : 0,
                closedAt: new Date() 
              }
            : t
        )
      );

      if (won) {
        updateBalance(amount + (amount * selectedMarket.profitPercentage / 100), isDemo);
      }
    }, selectedExpiry.value * 1000);
  };

  const getOpenTrades = () => trades.filter(t => t.status === 'open');
  const getClosedTrades = () => trades.filter(t => t.status !== 'open');

  return (
    <TradingContext.Provider value={{
      markets,
      selectedMarket,
      trades,
      isDemo,
      expiryOptions,
      selectedExpiry,
      setSelectedMarket,
      setIsDemo,
      setSelectedExpiry,
      placeTrade,
      getOpenTrades,
      getClosedTrades,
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
