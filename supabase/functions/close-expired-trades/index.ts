import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createLogger, extractHeaders } from "../_shared/logger.ts";
import { 
  applyRateLimitPersistent, 
  RATE_LIMIT_CONFIGS, 
  createRateLimitResponse, 
  logBlockedRequest 
} from "../_shared/rateLimit.ts";

// Allowed origins - production and preview
const allowedOrigins = [
  'https://binarytrade26.lovable.app',
  'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app',
  'https://62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovableproject.com',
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
async function fetchBinancePrices(symbols: string[], logger: ReturnType<typeof createLogger>): Promise<Record<string, number>> {
  const prices: Record<string, number> = {};
  const startTime = Date.now();
  
  try {
    // Map original symbols to Binance format
    const symbolMap: Record<string, string> = {};
    const cryptoSymbols = symbols.filter(s => s.includes('/USDT'));
    
    for (const sym of cryptoSymbols) {
      const binanceSymbol = sym.replace('/', '');
      symbolMap[binanceSymbol] = sym;
    }
    
    if (Object.keys(symbolMap).length === 0) {
      logger.debug('No crypto symbols to fetch from Binance');
      return prices;
    }
    
    const response = await fetch('https://api.binance.com/api/v3/ticker/price');
    if (!response.ok) {
      logger.warn('Binance API returned non-OK status', { status: response.status });
      return prices;
    }
    
    const data = await response.json();
    
    for (const item of data) {
      if (symbolMap[item.symbol]) {
        const originalSymbol = symbolMap[item.symbol];
        prices[originalSymbol] = parseFloat(item.price);
      }
    }
    
    logger.logPerformance('binance_batch_price_fetch', Date.now() - startTime, { 
      symbols_count: Object.keys(prices).length,
      symbols: Object.keys(prices),
    });
  } catch (error) {
    logger.error('Failed to fetch Binance prices', error);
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
  const logger = createLogger('close-expired-trades');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/close-expired-trades', extractHeaders(req));
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Apply persistent rate limiting for background jobs
  const { result: rateLimitResult, identifier } = await applyRateLimitPersistent(req, null, RATE_LIMIT_CONFIGS.background);
  
  if (!rateLimitResult.allowed) {
    logger.warn('Rate limit exceeded', { identifier, retry_after: rateLimitResult.retryAfter });
    await logBlockedRequest('/close-expired-trades', identifier, RATE_LIMIT_CONFIGS.background, rateLimitResult, req, null);
    return createRateLimitResponse(rateLimitResult, corsHeaders);
  }

  try {
    // ========== SECURITY: Allow CRON_SECRET or valid JWT ==========
    const cronSecret = Deno.env.get('CRON_SECRET');
    const providedSecret = req.headers.get('x-cron-secret');
    const authHeader = req.headers.get('authorization');
    
    const hasCronSecret = cronSecret && providedSecret === cronSecret;
    let hasValidJwt = false;
    
    if (authHeader && !hasCronSecret) {
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
      
      if (supabaseUrl && supabaseAnonKey) {
        try {
          const token = authHeader.replace('Bearer ', '');
          const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader } }
          });
          
          const { data: { user }, error } = await tempClient.auth.getUser(token);
          hasValidJwt = !!user && !error;
          if (hasValidJwt) {
            logger.setUserId(user!.id);
            logger.info('Authenticated via JWT', { user_id: user!.id });
          }
        } catch (e) {
          logger.warn('JWT validation failed', { error: e instanceof Error ? e.message : String(e) });
          hasValidJwt = false;
        }
      }
    }
    
    if (hasCronSecret) {
      logger.info('Authenticated via CRON_SECRET');
    }
    
    if (!hasCronSecret && !hasValidJwt) {
      logger.warn('Unauthorized access attempt');
      logger.logResponse(401);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    // ================================================

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      logger.error('Missing Supabase environment variables');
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
      logger.error('Failed to fetch trades', tradesError);
      throw tradesError;
    }

    if (!expiredTrades || expiredTrades.length === 0) {
      logger.info('No open trades found');
      logger.logResponse(200);
      return new Response(
        JSON.stringify({ success: true, message: 'No open trades found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    logger.info('Fetched open trades', { total_open_trades: expiredTrades.length });

    // Filter actually expired trades (created_at + expiry_time <= now)
    const now = Date.now();
    const actualExpiredTrades = (expiredTrades as unknown as TradeRecord[]).filter(trade => {
      const createdAt = new Date(trade.created_at).getTime();
      const expiryMs = trade.expiry_time * 1000;
      return (createdAt + expiryMs) <= now;
    });

    if (actualExpiredTrades.length === 0) {
      logger.info('No expired trades to process');
      logger.logResponse(200);
      return new Response(
        JSON.stringify({ success: true, message: 'No expired trades to process' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    logger.info('Processing expired trades', { expired_count: actualExpiredTrades.length });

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

    logger.info('Fetched base prices from database', { symbols_count: Object.keys(basePrices).length });

    // Fetch live prices from Binance for crypto pairs
    const cryptoPrices = await fetchBinancePrices(symbols, logger);
    
    // Fetch forex prices with small variations
    const forexSymbols = symbols.filter(s => !s.includes('/USDT'));
    const forexPrices = getForexPrices(forexSymbols, basePrices);
    
    // Merge all prices - crypto prices override base prices
    const livePrices: Record<string, number> = { ...basePrices, ...cryptoPrices, ...forexPrices };
    
    logger.info('Price sources merged', {
      base_count: Object.keys(basePrices).length,
      crypto_count: Object.keys(cryptoPrices).length,
      forex_count: Object.keys(forexPrices).length,
    });

    // Get refund settings
    const { data: settings } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'feature_toggles')
      .single();

    const settingsValue = settings?.value as { refund_enabled?: boolean; refund_percentage?: number } | null;
    const refundEnabled = settingsValue?.refund_enabled ?? true;
    const refundPercentage = settingsValue?.refund_percentage ?? 100;

    logger.info('Refund settings', { refund_enabled: refundEnabled, refund_percentage: refundPercentage });

    let processedCount = 0;
    let wonCount = 0;
    let lostCount = 0;
    let refundCount = 0;

    // Process each expired trade
    for (const trade of actualExpiredTrades) {
      const exitPrice = livePrices[trade.market_symbol] || Number(trade.entry_price);
      const entryPrice = Number(trade.entry_price);
      const profitPercentage = Number(trade.markets.profit_percentage);
      const amount = Number(trade.amount);
      
      let status: 'won' | 'lost' | 'refund';
      let profit: number;

      // Use a small threshold for "equal" prices to handle floating point
      const priceDiff = Math.abs(exitPrice - entryPrice);
      const threshold = entryPrice * 0.000001;
      
      if (refundEnabled && priceDiff <= threshold) {
        status = 'refund';
        profit = amount * (refundPercentage / 100);
        refundCount++;
      } else if (trade.direction === 'call') {
        if (exitPrice > entryPrice) {
          status = 'won';
          profit = amount * (profitPercentage / 100);
          wonCount++;
        } else {
          status = 'lost';
          profit = 0;
          lostCount++;
        }
      } else {
        if (exitPrice < entryPrice) {
          status = 'won';
          profit = amount * (profitPercentage / 100);
          wonCount++;
        } else {
          status = 'lost';
          profit = 0;
          lostCount++;
        }
      }

      logger.info('Trade result calculated', {
        trade_id: trade.id,
        entry_price: entryPrice,
        exit_price: exitPrice,
        direction: trade.direction,
        status,
        profit,
        amount,
        is_demo: trade.is_demo,
      });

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
        logger.error('Failed to update trade', updateError, { trade_id: trade.id });
        continue;
      }

      // Update wallet balance
      let amountToAdd = 0;
      if (status === 'won') {
        amountToAdd = amount + profit;
      } else if (status === 'refund') {
        amountToAdd = profit;
      }
      
      if (amountToAdd > 0) {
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
            
            logger.info('Demo wallet updated', {
              trade_id: trade.id,
              previous_balance: currentBalance,
              amount_added: amountToAdd,
              new_balance: currentBalance + amountToAdd,
            });
          } else {
            const currentBalance = Number(wallet.real_balance) || 0;
            await supabase
              .from('wallets')
              .update({ 
                real_balance: currentBalance + amountToAdd,
                updated_at: new Date().toISOString()
              })
              .eq('user_id', trade.user_id);
            
            logger.info('Real wallet updated', {
              trade_id: trade.id,
              previous_balance: currentBalance,
              amount_added: amountToAdd,
              new_balance: currentBalance + amountToAdd,
            });

            // Process trade commission for real money wins
            if (status === 'won') {
              try {
                await supabase.rpc('process_trade_commission', {
                  p_user_id: trade.user_id,
                  p_profit_amount: profit,
                  p_trade_id: trade.id
                });
                logger.info('Trade commission processed', { trade_id: trade.id, profit });
              } catch (commissionError) {
                logger.error('Failed to process commission', commissionError, { trade_id: trade.id });
              }
            }
          }
        }
      } else {
        logger.debug('No balance update needed (trade lost)', { trade_id: trade.id });
      }

      processedCount++;
    }

    logger.info('Trade processing completed', {
      processed: processedCount,
      won: wonCount,
      lost: lostCount,
      refunds: refundCount,
      duration_ms: logger.getDuration(),
    });

    logger.logResponse(200);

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
    logger.error('Unhandled error in close-expired-trades', error);
    logger.logResponse(500);
    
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
