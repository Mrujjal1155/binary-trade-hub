import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createLogger, extractHeaders } from "../_shared/logger.ts";
import { 
  applyRateLimitPersistent, 
  RATE_LIMIT_CONFIGS, 
  createRateLimitResponse, 
  logBlockedRequest 
} from "../_shared/rateLimit.ts";

import { getCorsHeaders } from "../_shared/cors.ts";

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
          
          const { data, error } = await tempClient.auth.getClaims(token);
          hasValidJwt = !!data?.claims && !error;
          if (hasValidJwt) {
            const userId = data!.claims.sub as string;
            logger.setUserId(userId);
            logger.info('Authenticated via JWT', { user_id: userId });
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
    
    // Get base prices and market types from database
    const { data: marketsData } = await supabase
      .from('markets')
      .select('symbol, current_price, type')
      .in('symbol', symbols);
    
    const basePrices: Record<string, number> = {};
    const marketTypes: Record<string, string> = {};
    marketsData?.forEach((m: { symbol: string; current_price: number; type: string }) => {
      basePrices[m.symbol] = Number(m.current_price);
      marketTypes[m.symbol] = m.type;
    });

    // Only fetch Binance prices for crypto symbols that need it
    const cryptoSymbols = symbols.filter(s => s.includes('/USDT'));
    let cryptoPrices: Record<string, number> = {};
    
    if (cryptoSymbols.length > 0) {
      cryptoPrices = await fetchBinancePrices(cryptoSymbols, logger);
    }

    // For OTC symbols: fetch deterministic price from candle-server
    const otcSymbols = symbols.filter(s => marketTypes[s] === 'otc');
    const otcPrices: Record<string, number> = {};
    
    if (otcSymbols.length > 0) {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      
      for (const otcSym of otcSymbols) {
        try {
          const tickUrl = `${supabaseUrl}/functions/v1/candle-server`;
          const resp = await fetch(tickUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${serviceKey}`,
            },
            body: JSON.stringify({
              mode: 'tick',
              symbol: otcSym,
              marketType: 'OTC',
              timeframe: '60',
            }),
          });
          
          if (resp.ok) {
            const tickData = await resp.json();
            if (tickData.c) {
              otcPrices[otcSym] = Number(tickData.c);
              logger.info('OTC deterministic price fetched', { symbol: otcSym, price: otcPrices[otcSym] });
            }
          } else {
            const errText = await resp.text();
            logger.warn('Failed to fetch OTC tick price', { symbol: otcSym, status: resp.status, error: errText });
          }
        } catch (e) {
          logger.warn('OTC tick fetch error', { symbol: otcSym, error: e instanceof Error ? e.message : String(e) });
        }
      }
    }
    
    // Forex: small variation from DB price (non-crypto, non-otc)
    const forexSymbols = symbols.filter(s => !s.includes('/USDT') && marketTypes[s] !== 'otc');
    const forexPrices = getForexPrices(forexSymbols, basePrices);
    
    // Merge all prices - OTC deterministic prices take priority
    const livePrices: Record<string, number> = { ...basePrices, ...cryptoPrices, ...forexPrices, ...otcPrices };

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

    // Get account level settings for bonus calculation
    const { data: levelSettings } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'account_levels')
      .maybeSingle();

    const accountLevels = (levelSettings?.value as any)?.levels || [];
    logger.info('Account levels loaded', { count: accountLevels.length });

    // Helper: get bonus percentage for a user based on their real balance
    const getUserBonusPercentage = async (userId: string): Promise<number> => {
      const { data: walletData } = await supabase
        .from('wallets')
        .select('real_balance')
        .eq('user_id', userId)
        .single();
      
      if (!walletData || accountLevels.length === 0) return 0;
      
      const realBalance = Number(walletData.real_balance) || 0;
      // Sort descending by min_balance to find highest qualifying level
      const sorted = [...accountLevels].sort((a: any, b: any) => b.min_balance - a.min_balance);
      const currentLevel = sorted.find((l: any) => realBalance >= l.min_balance);
      return currentLevel?.bonus_percentage || 0;
    };

    let processedCount = 0;
    let wonCount = 0;
    let lostCount = 0;
    let refundCount = 0;

    // Process each expired trade - ATOMIC: only update if still 'open' to prevent double-processing
    for (const trade of actualExpiredTrades) {
      const exitPrice = livePrices[trade.market_symbol] || Number(trade.entry_price);
      const entryPrice = Number(trade.entry_price);
      const baseProfitPercentage = Number(trade.markets.profit_percentage);
      const amount = Number(trade.amount);
      
      // Apply account level bonus for REAL trades only
      let bonusPercentage = 0;
      if (!trade.is_demo) {
        bonusPercentage = await getUserBonusPercentage(trade.user_id);
      }
      const profitPercentage = baseProfitPercentage + bonusPercentage;
      
      if (bonusPercentage > 0) {
        logger.info('Account level bonus applied', {
          trade_id: trade.id,
          base_profit: baseProfitPercentage,
          bonus: bonusPercentage,
          total_profit_pct: profitPercentage,
        });
      }
      
      let status: 'won' | 'lost' | 'refund';
      let profit: number;

      // Use exact comparison - only refund when prices are truly identical
      const priceDiff = Math.abs(exitPrice - entryPrice);
      
      if (refundEnabled && priceDiff === 0) {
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

      // ATOMIC: Update trade ONLY if status is still 'open' (prevents double-processing)
      const { data: updatedRows, error: updateError } = await supabase
        .from('trades')
        .update({
          status,
          exit_price: exitPrice,
          profit,
          closed_at: new Date().toISOString()
        })
        .eq('id', trade.id)
        .eq('status', 'open')  // CRITICAL: Only update if still open
        .select('id');

      if (updateError) {
        logger.error('Failed to update trade', updateError, { trade_id: trade.id });
        continue;
      }

      // If no rows were updated, another process already handled this trade
      if (!updatedRows || updatedRows.length === 0) {
        logger.warn('Trade already processed by another instance, skipping', { trade_id: trade.id });
        continue;
      }

      // Update wallet balance using atomic RPC to prevent race conditions
      let amountToAdd = 0;
      if (status === 'won') {
        amountToAdd = amount + profit;
      } else if (status === 'refund') {
        amountToAdd = profit;
      }
      
      if (amountToAdd > 0) {
        const balanceColumn = trade.is_demo ? 'demo_balance' : 'real_balance';
        
        // ATOMIC increment: use raw SQL via rpc to prevent read-then-write race
        const { error: walletError } = await supabase.rpc('increment_wallet_balance', {
          p_user_id: trade.user_id,
          p_column: balanceColumn,
          p_amount: amountToAdd,
        }).single();
        
        if (walletError) {
          // Fallback to non-atomic if RPC doesn't exist yet
          logger.warn('Atomic increment failed, using fallback', { error: walletError.message });
          const { data: wallet } = await supabase
            .from('wallets')
            .select('demo_balance, real_balance')
            .eq('user_id', trade.user_id)
            .single();
          
          if (wallet) {
            const currentBalance = Number(trade.is_demo ? wallet.demo_balance : wallet.real_balance) || 0;
            await supabase
              .from('wallets')
              .update({ 
                [balanceColumn]: currentBalance + amountToAdd,
                updated_at: new Date().toISOString()
              })
              .eq('user_id', trade.user_id);
          }
        }
        
        logger.info('Wallet updated', {
          trade_id: trade.id,
          amount_added: amountToAdd,
          is_demo: trade.is_demo,
        });

        // Process trade commission for real money wins
        if (!trade.is_demo && status === 'won') {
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
