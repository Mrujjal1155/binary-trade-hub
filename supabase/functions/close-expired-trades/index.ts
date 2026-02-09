import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Allowed origins - production and preview
const allowedOrigins = [
  'https://binarytrade26.lovable.app',
  'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app',
  'http://localhost:5173',
  'http://localhost:3000',
];

const getCorsHeaders = (origin?: string | null) => {
  const allowedOrigin = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
};

interface TradeRecord {
  id: string;
  user_id: string;
  market_id: string;
  market_symbol: string;
  amount: number;
  direction: 'call' | 'put';
  entry_price: number;
  expiry_time: number;
  is_demo: boolean;
  created_at: string;
  markets: {
    current_price: number;
    profit_percentage: number;
    type: string;
  };
}

// Fetch live prices from Binance API
async function fetchBinancePrices(symbols: string[]): Promise<Record<string, number>> {
  const prices: Record<string, number> = {};
  
  try {
    // Map original symbols to Binance format
    const symbolMap: Record<string, string> = {};
    const cryptoSymbols = symbols.filter(s => s.includes('/USDT'));
    
    for (const sym of cryptoSymbols) {
      // BTC/USDT -> BTCUSDT
      const binanceSymbol = sym.replace('/', '');
      symbolMap[binanceSymbol] = sym;
    }
    
    if (Object.keys(symbolMap).length === 0) return prices;
    
    const response = await fetch('https://api.binance.com/api/v3/ticker/price');
    if (!response.ok) {
      console.error('Binance API error:', response.status);
      return prices;
    }
    
    const data = await response.json();
    
    for (const item of data) {
      // Check if this is one of our symbols
      if (symbolMap[item.symbol]) {
        const originalSymbol = symbolMap[item.symbol];
        prices[originalSymbol] = parseFloat(item.price);
      }
    }
    
    console.log('Fetched Binance prices for:', Object.keys(prices), 'Values:', prices);
  } catch (error) {
    console.error('Error fetching Binance prices:', error);
  }
  
  return prices;
}

// Fetch forex rates with small variations
function getForexPrices(symbols: string[], basePrices: Record<string, number>): Record<string, number> {
  const prices: Record<string, number> = {};
  
  for (const symbol of symbols) {
    if (!symbol.includes('/USDT') && basePrices[symbol]) {
      // Add small random variation to simulate forex movement (0.001% to 0.01%)
      const variation = (Math.random() - 0.5) * 0.0002;
      prices[symbol] = basePrices[symbol] * (1 + variation);
    }
  }
  
  return prices;
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // ========== SECURITY: Allow CRON_SECRET or valid JWT ==========
    const cronSecret = Deno.env.get('CRON_SECRET');
    const providedSecret = req.headers.get('x-cron-secret');
    const authHeader = req.headers.get('authorization');
    
    // Check if request has valid cron secret OR valid JWT token
    const hasCronSecret = cronSecret && providedSecret === cronSecret;
    let hasValidJwt = false;
    
    if (authHeader && !hasCronSecret) {
      // Verify JWT token using Supabase client with anon key
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
      
      if (supabaseUrl && supabaseAnonKey) {
        try {
          // Extract token from Bearer header
          const token = authHeader.replace('Bearer ', '');
          
          const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader } }
          });
          
          // CRITICAL: Must pass token explicitly when verify_jwt=false in Lovable Cloud
          const { data: { user }, error } = await tempClient.auth.getUser(token);
          hasValidJwt = !!user && !error;
          if (hasValidJwt) {
            console.log('Authenticated user:', user?.id);
          }
        } catch (e) {
          console.error('JWT validation error:', e);
          hasValidJwt = false;
        }
      }
    }
    
    if (!hasCronSecret && !hasValidJwt) {
      console.error('Unauthorized access attempt to close-expired-trades');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    // ================================================

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all open trades that have expired
    const { data: expiredTrades, error: tradesError } = await supabase
      .from('trades')
      .select(`
        id,
        user_id,
        market_id,
        market_symbol,
        amount,
        direction,
        entry_price,
        expiry_time,
        is_demo,
        created_at,
        markets (
          current_price,
          profit_percentage,
          type
        )
      `)
      .eq('status', 'open');

    if (tradesError) {
      console.error('Error fetching trades:', tradesError);
      throw tradesError;
    }

    if (!expiredTrades || expiredTrades.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No open trades found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Filter actually expired trades (created_at + expiry_time <= now)
    const now = Date.now();
    const actualExpiredTrades = (expiredTrades as unknown as TradeRecord[]).filter(trade => {
      const createdAt = new Date(trade.created_at).getTime();
      const expiryMs = trade.expiry_time * 1000;
      return (createdAt + expiryMs) <= now;
    });

    if (actualExpiredTrades.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No expired trades to process' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing ${actualExpiredTrades.length} expired trades`);

    // Get unique symbols
    const symbols = [...new Set(actualExpiredTrades.map(t => t.market_symbol))];
    
    // Get base prices from database for forex pairs
    const { data: marketsData } = await supabase
      .from('markets')
      .select('symbol, current_price')
      .in('symbol', symbols);
    
    const basePrices: Record<string, number> = {};
    marketsData?.forEach((m: { symbol: string; current_price: number }) => {
      basePrices[m.symbol] = Number(m.current_price);
    });

    // Fetch live prices from Binance for crypto pairs
    const cryptoPrices = await fetchBinancePrices(symbols);
    
    // Fetch forex prices with small variations
    const forexSymbols = symbols.filter(s => !s.includes('/USDT'));
    const forexPrices = getForexPrices(forexSymbols, basePrices);
    
    // Merge all prices - crypto prices override base prices
    const livePrices: Record<string, number> = { ...basePrices, ...cryptoPrices, ...forexPrices };
    
    console.log('Live prices:', livePrices);

    // Get refund settings
    const { data: settings } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'feature_toggles')
      .single();

    const settingsValue = settings?.value as { refund_enabled?: boolean; refund_percentage?: number } | null;
    const refundEnabled = settingsValue?.refund_enabled ?? true;
    const refundPercentage = settingsValue?.refund_percentage ?? 100;

    let processedCount = 0;
    let wonCount = 0;
    let lostCount = 0;
    let refundCount = 0;

    // Process each expired trade
    for (const trade of actualExpiredTrades) {
      // Use live exit price from Binance, fallback to base price
      const exitPrice = livePrices[trade.market_symbol] || Number(trade.entry_price);
      const entryPrice = Number(trade.entry_price);
      const profitPercentage = Number(trade.markets.profit_percentage);
      const amount = Number(trade.amount);
      
      let status: 'won' | 'lost' | 'refund';
      let profit: number;

      console.log(`Trade ${trade.id}: entry=${entryPrice}, exit=${exitPrice}, direction=${trade.direction}`);

      // Determine trade result
      // Use a small threshold for "equal" prices to handle floating point
      const priceDiff = Math.abs(exitPrice - entryPrice);
      const threshold = entryPrice * 0.000001; // 0.0001% threshold
      
      if (refundEnabled && priceDiff <= threshold) {
        // Prices are effectively equal = REFUND
        status = 'refund';
        profit = amount * (refundPercentage / 100);
        refundCount++;
        console.log(`Trade ${trade.id}: REFUND (prices equal within threshold)`);
      } else if (trade.direction === 'call') {
        // CALL wins if price went UP
        if (exitPrice > entryPrice) {
          status = 'won';
          profit = amount * (profitPercentage / 100);
          wonCount++;
          console.log(`Trade ${trade.id}: WON (call, price went up)`);
        } else {
          status = 'lost';
          profit = 0;
          lostCount++;
          console.log(`Trade ${trade.id}: LOST (call, price went down)`);
        }
      } else {
        // PUT wins if price went DOWN
        if (exitPrice < entryPrice) {
          status = 'won';
          profit = amount * (profitPercentage / 100);
          wonCount++;
          console.log(`Trade ${trade.id}: WON (put, price went down)`);
        } else {
          status = 'lost';
          profit = 0;
          lostCount++;
          console.log(`Trade ${trade.id}: LOST (put, price went up)`);
        }
      }

      // Update trade record
      const { error: updateError } = await supabase
        .from('trades')
        .update({
          status,
          exit_price: exitPrice,
          profit,
          closed_at: new Date().toISOString()
        })
        .eq('id', trade.id);

      if (updateError) {
        console.error(`Error updating trade ${trade.id}:`, updateError);
        continue;
      }

      // Update wallet balance
      // Balance was already deducted when trade was placed
      // Now we add back based on result:
      // - WON: amount + profit (original investment + earnings)
      // - REFUND: amount (full refund of original investment)
      // - LOST: nothing (already deducted)
      
      let amountToAdd = 0;
      if (status === 'won') {
        amountToAdd = amount + profit; // Return investment + profit
      } else if (status === 'refund') {
        amountToAdd = profit; // Return refund amount (usually 100% of investment)
      }
      // LOST: amountToAdd stays 0, nothing added back
      
      if (amountToAdd > 0) {
        // Get current wallet balance
        const { data: wallet } = await supabase
          .from('wallets')
          .select('demo_balance, real_balance')
          .eq('user_id', trade.user_id)
          .single();
        
        if (wallet) {
          if (trade.is_demo) {
            const currentBalance = Number(wallet.demo_balance) || 0;
            await supabase
              .from('wallets')
              .update({ 
                demo_balance: currentBalance + amountToAdd,
                updated_at: new Date().toISOString()
              })
              .eq('user_id', trade.user_id);
            console.log(`Demo wallet updated: +${amountToAdd} (status: ${status})`);
          } else {
            const currentBalance = Number(wallet.real_balance) || 0;
            await supabase
              .from('wallets')
              .update({ 
                real_balance: currentBalance + amountToAdd,
                updated_at: new Date().toISOString()
              })
              .eq('user_id', trade.user_id);
            console.log(`Real wallet updated: +${amountToAdd} (status: ${status})`);

            // Process trade commission for real money wins
            if (status === 'won') {
              try {
                await supabase.rpc('process_trade_commission', {
                  p_user_id: trade.user_id,
                  p_profit_amount: profit,
                  p_trade_id: trade.id
                });
              } catch (commissionError) {
                console.error('Error processing commission:', commissionError);
              }
            }
          }
        }
      } else {
        console.log(`Trade ${trade.id}: LOST - no balance update (already deducted)`);
      }

      processedCount++;
    }

    console.log(`Processed ${processedCount} trades: ${wonCount} won, ${lostCount} lost, ${refundCount} refunds`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Processed ${processedCount} trades`,
        stats: { won: wonCount, lost: lostCount, refunds: refundCount }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Error in close-expired-trades function:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});
