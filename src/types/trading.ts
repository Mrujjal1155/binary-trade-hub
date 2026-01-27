export interface User {
  id: string;
  email: string;
  name: string;
  demoBalance: number;
  realBalance: number;
  isActive: boolean;
  createdAt: Date;
  avatar?: string;
}

export interface Market {
  id: string;
  symbol: string;
  name: string;
  type: 'forex' | 'crypto';
  currentPrice: number;
  change24h: number;
  profitPercentage: number;
  isActive: boolean;
  icon?: string;
}

export interface Trade {
  id: string;
  userId: string;
  marketId: string;
  marketSymbol: string;
  amount: number;
  direction: 'call' | 'put';
  entryPrice: number;
  exitPrice?: number;
  expiryTime: number; // in seconds
  status: 'open' | 'won' | 'lost';
  profit?: number;
  createdAt: Date;
  closedAt?: Date;
  isDemo: boolean;
}

export interface ExpiryOption {
  label: string;
  value: number; // seconds
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalTrades: number;
  openTrades: number;
  totalVolume: number;
  todayVolume: number;
}
