import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createLogger, extractHeaders } from "../_shared/logger.ts";
import { 
  applyRateLimitPersistent, 
  RATE_LIMIT_CONFIGS, 
  createRateLimitResponse, 
  getRateLimitHeaders,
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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
};

// Fetch live price from Binance API
async function fetchBinancePrice(symbol: string, logger: ReturnType<typeof createLogger>): Promise<number | null> {
  const startTime = Date.now();
  try {
    const binanceSymbol = symbol.replace('/', '');
    const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${binanceSymbol}`);
    
    if (!response.ok) {
      logger.warn('Binance API returned non-OK status', { symbol, status: response.status });
      return null;
    }
    
    const data = await response.json();
    const price = parseFloat(data.price);
    
    logger.logPerformance('binance_price_fetch', Date.now() - startTime, { symbol, price });
    return price;
  } catch (error) {
    logger.error('Failed to fetch Binance price', error, { symbol });
    return null;
  }
}

serve(async (req) => {
  const logger = createLogger('place-trade');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/place-trade', extractHeaders(req));

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Apply persistent rate limiting (database-based for accuracy across instances)
  const { result: rateLimitResult, identifier } = await applyRateLimitPersistent(req, null, RATE_LIMIT_CONFIGS.trading);
  
  if (!rateLimitResult.allowed) {
    logger.warn('Rate limit exceeded', { identifier, retry_after: rateLimitResult.retryAfter });
    // Log blocked request for monitoring
    await logBlockedRequest('/place-trade', identifier, RATE_LIMIT_CONFIGS.trading, rateLimitResult, req, null);
    return createRateLimitResponse(rateLimitResult, corsHeaders);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      logger.error('Missing Supabase environment variables');
      throw new Error('Missing Supabase environment variables');
    }

    // Get authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      logger.warn('Authorization header missing');
      logger.logResponse(401);
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Verify the user token using getClaims for ES256 compatibility
    const token = authHeader.replace('Bearer ', '');
    const tempClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });
    const { data: claimsData, error: authError } = await tempClient.auth.getClaims(token);
    
    if (authError || !claimsData?.claims) {
      logger.warn('Invalid authentication token', { error: authError?.message });
      logger.logResponse(401);
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const user = { id: claimsData.claims.sub as string, email: claimsData.claims.email as string };
    logger.setUserId(user.id);
    logger.info('User authenticated', { email: user.email });

    // Parse request body
    const { market_id, market_symbol, market_type, amount, direction, expiry_time, is_demo, current_price } = await req.json();

    logger.info('Trade request received', {
      market_id,
      market_symbol,
      market_type,
      amount,
      direction,
      expiry_time,
      is_demo,
    });

    if (!market_id || !market_symbol || !amount || !direction || !expiry_time) {
      logger.warn('Missing required fields in trade request');
      logger.logResponse(400);
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get wallet and check balance
    const { data: wallet, error: walletFetchError } = await supabase
      .from('wallets')
      .select('demo_balance, real_balance')
      .eq('user_id', user.id)
      .single();

    if (walletFetchError || !wallet) {
      logger.error('Wallet not found', walletFetchError);
      logger.logResponse(404);
      return new Response(
        JSON.stringify({ error: 'Wallet not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const balance = is_demo ? Number(wallet.demo_balance) : Number(wallet.real_balance);
    logger.info('Balance check', { balance, amount, is_demo });
    
    if (amount > balance) {
      logger.warn('Insufficient balance', { balance, amount, is_demo });
      logger.logResponse(400);
      return new Response(
        JSON.stringify({ error: 'Insufficient balance' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch live entry price
    // Priority: 1. Live Binance (crypto) 2. Frontend current_price (OTC/Forex) 3. DB fallback
    let entryPrice: number;
    let priceSource: string;
    
    if (market_type === 'crypto') {
      const livePrice = await fetchBinancePrice(market_symbol, logger);
      if (livePrice) {
        entryPrice = livePrice;
        priceSource = 'binance_live';
      } else {
        const { data: market } = await supabase
          .from('markets')
          .select('current_price')
          .eq('id', market_id)
          .single();
        entryPrice = market ? Number(market.current_price) : 0;
        priceSource = 'database_fallback';
      }
    } else if (market_type === 'otc' || market_type === 'forex') {
      if (current_price && current_price > 0) {
        entryPrice = current_price;
        priceSource = 'frontend_realtime';
      } else {
        const { data: market } = await supabase
          .from('markets')
          .select('current_price')
          .eq('id', market_id)
          .single();
        entryPrice = market ? Number(market.current_price) : 0;
        priceSource = 'database_fallback';
      }
    } else {
      const { data: market } = await supabase
        .from('markets')
        .select('current_price')
        .eq('id', market_id)
        .single();
      entryPrice = market ? Number(market.current_price) : 0;
      priceSource = 'database';
    }

    logger.info('Entry price determined', { entryPrice, priceSource, market_type, market_symbol });

    if (!entryPrice) {
      logger.error('Could not determine entry price', null, { market_id, market_symbol });
      logger.logResponse(500);
      return new Response(
        JSON.stringify({ error: 'Could not determine entry price' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Deduct balance first
    const balanceColumn = is_demo ? 'demo_balance' : 'real_balance';
    const newBalance = balance - amount;
    
    const { error: walletError } = await supabase
      .from('wallets')
      .update({ 
        [balanceColumn]: newBalance,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', user.id);

    if (walletError) {
      logger.error('Failed to deduct balance', walletError);
      logger.logResponse(500);
      return new Response(
        JSON.stringify({ error: 'Failed to deduct balance' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    logger.info('Balance deducted', { previousBalance: balance, newBalance, amount });

    // Create trade record
    const { data: trade, error: tradeError } = await supabase
      .from('trades')
      .insert({
        user_id: user.id,
        market_id,
        market_symbol,
        amount,
        direction,
        entry_price: entryPrice,
        expiry_time,
        status: 'open',
        is_demo,
      })
      .select()
      .single();

    if (tradeError) {
      // Rollback balance
      logger.warn('Trade creation failed, rolling back balance', { tradeError: tradeError.message });
      
      await supabase
        .from('wallets')
        .update({ 
          [balanceColumn]: balance,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);
      
      logger.error('Failed to create trade', tradeError);
      logger.logResponse(500);
      return new Response(
        JSON.stringify({ error: 'Failed to create trade' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    logger.info('Trade placed successfully', {
      trade_id: trade.id,
      entry_price: entryPrice,
      amount,
      direction,
      market_symbol,
      is_demo,
      expiry_time,
    });

    logger.logResponse(200, { trade_id: trade.id });

    return new Response(
      JSON.stringify({ 
        success: true, 
        trade,
        entry_price: entryPrice,
        new_balance: newBalance
      }),
      { 
        headers: { 
          ...corsHeaders, 
          ...getRateLimitHeaders(rateLimitResult),
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    logger.error('Unhandled error in place-trade', error);
    logger.logResponse(500);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
