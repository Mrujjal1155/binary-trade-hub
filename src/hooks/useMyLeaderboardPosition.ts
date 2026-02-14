import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const useMyLeaderboardPosition = (period: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['my-leaderboard-position', period, user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      // Calculate date range based on period
      const now = new Date();
      let startDate: string;

      switch (period) {
        case 'daily':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
          break;
        case 'weekly': {
          const d = new Date(now);
          d.setDate(d.getDate() - d.getDay());
          d.setHours(0, 0, 0, 0);
          startDate = d.toISOString();
          break;
        }
        case 'monthly':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
          break;
        default:
          startDate = '2000-01-01T00:00:00.000Z';
      }

      // Fetch user's closed trades in the period
      const [tradesResult, copyResult] = await Promise.all([
        supabase
          .from('trades')
          .select('profit, status, amount')
          .eq('user_id', user.id)
          .eq('is_demo', false)
          .in('status', ['won', 'lost'])
          .gte('closed_at', startDate),
        supabase
          .from('copy_investments')
          .select('profit, status')
          .eq('user_id', user.id)
          .eq('is_demo', false)
          .eq('status', 'completed')
          .not('profit', 'is', null)
          .gte('completed_at', startDate),
      ]);

      if (tradesResult.error) {
        console.error('Error fetching user trades:', tradesResult.error);
        return null;
      }

      const trades = tradesResult.data || [];
      const copyInvestments = copyResult.data || [];

      // Calculate net P&L matching the RPC: won trades add profit, lost trades subtract amount
      const tradeProfit = trades.reduce((sum, t) => {
        if (t.status === 'won') return sum + (t.profit || 0);
        if (t.status === 'lost') return sum - ((t as any).amount || 0);
        return sum;
      }, 0);
      const copyProfit = copyInvestments.reduce((sum, c) => sum + (c.profit || 0), 0);
      const totalProfit = tradeProfit + copyProfit;

      const totalTrades = trades.length + copyInvestments.length;
      const wonTrades = trades.filter(t => t.status === 'won').length + copyInvestments.filter(c => (c.profit || 0) > 0).length;
      const winRate = totalTrades > 0 ? Math.round((wonTrades / totalTrades) * 100) : 0;
      const copyTradeCount = copyInvestments.length;

      // Count how many leaderboard entries (default) have higher profit
      const { count: defaultAbove } = await supabase
        .from('leaderboard_entries')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true)
        .gt('profit', totalProfit);

      // Count real users with higher net P&L using the RPC (limited but sufficient for ranking above)
      // Since RPC is capped at 1000, we use the default entries count + estimate from RPC for real users
      const { data: leaderboard } = await supabase
        .rpc('get_combined_leaderboard', { p_period: period });

      let realUsersAbove = 0;
      if (leaderboard) {
        for (const entry of leaderboard) {
          if (entry.is_default) continue; // already counted from default entries
          if (entry.id === user.id) continue;
          if (entry.profit > totalProfit) realUsersAbove++;
        }
      }

      const position = (defaultAbove || 0) + realUsersAbove + 1;

      return {
        profit: totalProfit,
        trades: totalTrades,
        winRate,
        position: totalTrades > 0 ? position : null,
        copyTrades: copyTradeCount,
        regularTrades: trades.length,
      };
    },
    enabled: !!user?.id,
    refetchInterval: 30000,
  });
};
