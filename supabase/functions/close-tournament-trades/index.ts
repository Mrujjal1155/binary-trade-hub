import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

// Fetch live price from Binance API
async function fetchBinancePrice(symbol: string): Promise<number | null> {
  try {
    const binanceSymbol = symbol.replace('/', '');
    const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${binanceSymbol}`);
    if (!response.ok) return null;
    const data = await response.json();
    return parseFloat(data.price);
  } catch (error) {
    console.error('Error fetching Binance price:', error);
    return null;
  }
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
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
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
      
      if (supabaseUrl && supabaseAnonKey) {
        try {
          // Extract token from Bearer header
          const token = authHeader.replace('Bearer ', '');
          
          const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader } }
          });
          
          // CRITICAL: Use getClaims for ES256 compatibility in Lovable Cloud
          const { data: claimsData, error } = await tempClient.auth.getClaims(token);
          hasValidJwt = !!claimsData?.claims && !error;
          if (hasValidJwt) {
            console.log('Authenticated user:', claimsData!.claims.sub);
          }
        } catch (e) {
          console.error('JWT validation error:', e);
          hasValidJwt = false;
        }
      }
    }
    
    if (!hasCronSecret && !hasValidJwt) {
      console.error('Unauthorized access attempt to close-tournament-trades');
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

    // Get all open tournament trades that have expired
    const { data: openTrades, error: fetchError } = await supabase
      .from('tournament_trades')
      .select(`
        *,
        tournaments!inner(
          id,
          status,
          fixed_payout_percentage
        )
      `)
      .eq('status', 'open');

    if (fetchError) {
      console.error('Error fetching open tournament trades:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch trades' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!openTrades || openTrades.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No open tournament trades to close', closed: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let closedCount = 0;

    for (const trade of openTrades) {
      const createdAt = new Date(trade.created_at).getTime();
      const expiryMs = trade.expiry_time * 1000;
      const expiryTime = createdAt + expiryMs;

      if (Date.now() < expiryTime) {
        continue; // Trade hasn't expired yet
      }

      // Get current price
      let exitPrice: number | null = null;

      // Try Binance first for crypto
      const livePrice = await fetchBinancePrice(trade.market_symbol);
      if (livePrice) {
        exitPrice = livePrice;
      }

      // Fallback to market table
      if (!exitPrice) {
        const { data: market } = await supabase
          .from('markets')
          .select('current_price')
          .eq('symbol', trade.market_symbol)
          .single();
        
        if (market) {
          exitPrice = Number(market.current_price);
        }
      }

      if (!exitPrice) {
        console.error(`Could not get exit price for ${trade.market_symbol}`);
        continue;
      }

      // Close the trade using the RPC function
      const { error: closeError } = await supabase.rpc('close_tournament_trade', {
        p_trade_id: trade.id,
        p_exit_price: exitPrice,
      });

      if (closeError) {
        console.error(`Error closing tournament trade ${trade.id}:`, closeError);
        continue;
      }

      closedCount++;
      console.log(`Closed tournament trade ${trade.id}: Entry $${trade.entry_price} → Exit $${exitPrice}`);
    }

    return new Response(
      JSON.stringify({ 
        message: `Closed ${closedCount} tournament trades`,
        closed: closedCount 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in close-tournament-trades function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
