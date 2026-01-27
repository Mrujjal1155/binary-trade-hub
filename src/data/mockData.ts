import { Market, Trade, User, ExpiryOption, AdminStats } from '@/types/trading';

export const forexMarkets: Market[] = [
  { id: '1', symbol: 'EUR/USD', name: 'Euro / US Dollar', type: 'forex', currentPrice: 1.0876, change24h: 0.15, profitPercentage: 85, isActive: true },
  { id: '2', symbol: 'GBP/USD', name: 'British Pound / US Dollar', type: 'forex', currentPrice: 1.2654, change24h: -0.23, profitPercentage: 82, isActive: true },
  { id: '3', symbol: 'USD/JPY', name: 'US Dollar / Japanese Yen', type: 'forex', currentPrice: 149.85, change24h: 0.42, profitPercentage: 80, isActive: true },
  { id: '4', symbol: 'AUD/USD', name: 'Australian Dollar / US Dollar', type: 'forex', currentPrice: 0.6543, change24h: -0.18, profitPercentage: 78, isActive: true },
  { id: '5', symbol: 'USD/CAD', name: 'US Dollar / Canadian Dollar', type: 'forex', currentPrice: 1.3621, change24h: 0.08, profitPercentage: 79, isActive: true },
];

export const cryptoMarkets: Market[] = [
  { id: '6', symbol: 'BTC/USDT', name: 'Bitcoin / Tether', type: 'crypto', currentPrice: 67432.50, change24h: 2.35, profitPercentage: 90, isActive: true },
  { id: '7', symbol: 'ETH/USDT', name: 'Ethereum / Tether', type: 'crypto', currentPrice: 3521.80, change24h: 1.87, profitPercentage: 88, isActive: true },
  { id: '8', symbol: 'BNB/USDT', name: 'Binance Coin / Tether', type: 'crypto', currentPrice: 584.20, change24h: -0.95, profitPercentage: 85, isActive: true },
  { id: '9', symbol: 'SOL/USDT', name: 'Solana / Tether', type: 'crypto', currentPrice: 178.45, change24h: 4.21, profitPercentage: 86, isActive: true },
  { id: '10', symbol: 'XRP/USDT', name: 'Ripple / Tether', type: 'crypto', currentPrice: 0.5234, change24h: -1.32, profitPercentage: 82, isActive: true },
];

export const allMarkets: Market[] = [...forexMarkets, ...cryptoMarkets];

export const expiryOptions: ExpiryOption[] = [
  { label: '5 sec', value: 5 },
  { label: '30 sec', value: 30 },
  { label: '1 min', value: 60 },
  { label: '5 min', value: 300 },
  { label: '15 min', value: 900 },
  { label: '1 hour', value: 3600 },
];

export const mockUser: User = {
  id: '1',
  email: 'trader@example.com',
  name: 'John Trader',
  demoBalance: 10000,
  realBalance: 0,
  isActive: true,
  createdAt: new Date('2024-01-15'),
};

export const mockUsers: User[] = [
  { id: '1', email: 'john@example.com', name: 'John Smith', demoBalance: 10000, realBalance: 5000, isActive: true, createdAt: new Date('2024-01-15') },
  { id: '2', email: 'jane@example.com', name: 'Jane Doe', demoBalance: 8500, realBalance: 2500, isActive: true, createdAt: new Date('2024-01-20') },
  { id: '3', email: 'mike@example.com', name: 'Mike Johnson', demoBalance: 12000, realBalance: 0, isActive: false, createdAt: new Date('2024-02-01') },
  { id: '4', email: 'sarah@example.com', name: 'Sarah Williams', demoBalance: 7500, realBalance: 10000, isActive: true, createdAt: new Date('2024-02-10') },
  { id: '5', email: 'alex@example.com', name: 'Alex Brown', demoBalance: 15000, realBalance: 3000, isActive: true, createdAt: new Date('2024-02-15') },
];

export const mockTrades: Trade[] = [
  { id: '1', userId: '1', marketId: '1', marketSymbol: 'EUR/USD', amount: 100, direction: 'call', entryPrice: 1.0865, exitPrice: 1.0878, expiryTime: 60, status: 'won', profit: 85, createdAt: new Date('2024-03-01T10:30:00'), closedAt: new Date('2024-03-01T10:31:00'), isDemo: true },
  { id: '2', userId: '1', marketId: '6', marketSymbol: 'BTC/USDT', amount: 250, direction: 'put', entryPrice: 67500, exitPrice: 67480, expiryTime: 300, status: 'won', profit: 225, createdAt: new Date('2024-03-01T11:00:00'), closedAt: new Date('2024-03-01T11:05:00'), isDemo: true },
  { id: '3', userId: '1', marketId: '2', marketSymbol: 'GBP/USD', amount: 150, direction: 'call', entryPrice: 1.2660, exitPrice: 1.2655, expiryTime: 60, status: 'lost', profit: -150, createdAt: new Date('2024-03-01T14:20:00'), closedAt: new Date('2024-03-01T14:21:00'), isDemo: true },
  { id: '4', userId: '1', marketId: '7', marketSymbol: 'ETH/USDT', amount: 200, direction: 'call', entryPrice: 3510, expiryTime: 60, status: 'open', createdAt: new Date(), isDemo: true },
];

export const adminStats: AdminStats = {
  totalUsers: 1247,
  activeUsers: 892,
  totalTrades: 45678,
  openTrades: 156,
  totalVolume: 2456789,
  todayVolume: 89432,
};
