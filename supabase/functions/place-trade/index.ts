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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
};

// Fetch live price from Binance API
async function fetchBinancePrice(symbol: string): Promise<number | null> {
  try {
    // Convert symbol format: BTC/USDT -> BTCUSDT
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
  
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    // Get authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Verify the user token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const { market_id, market_symbol, market_type, amount, direction, expiry_time, is_demo, current_price } = await req.json();

    if (!market_id || !market_symbol || !amount || !direction || !expiry_time) {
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
      return new Response(
        JSON.stringify({ error: 'Wallet not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const balance = is_demo ? Number(wallet.demo_balance) : Number(wallet.real_balance);
    if (amount > balance) {
      return new Response(
        JSON.stringify({ error: 'Insufficient balance' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch live entry price
    // Priority: 1. Live Binance (crypto) 2. Frontend current_price (OTC/Forex) 3. DB fallback
    let entryPrice: number;
    if (market_type === 'crypto') {
      const livePrice = await fetchBinancePrice(market_symbol);
      if (livePrice) {
        entryPrice = livePrice;
        console.log(`Using live Binance price for ${market_symbol}: $${livePrice}`);
      } else {
        // Fallback to market current_price
        const { data: market } = await supabase
          .from('markets')
          .select('current_price')
          .eq('id', market_id)
          .single();
        entryPrice = market ? Number(market.current_price) : 0;
        console.log(`Fallback to DB market price: $${entryPrice}`);
      }
    } else if (market_type === 'otc' || market_type === 'forex') {
      // For OTC and Forex: Use frontend's real-time price
      // This is the price shown on the chart at the moment user clicks
      if (current_price && current_price > 0) {
        entryPrice = current_price;
        console.log(`Using frontend real-time price for ${market_symbol}: $${entryPrice}`);
      } else {
        // Fallback to DB (less accurate but works)
        const { data: market } = await supabase
          .from('markets')
          .select('current_price')
          .eq('id', market_id)
          .single();
        entryPrice = market ? Number(market.current_price) : 0;
        console.log(`Fallback to DB price for ${market_type}: $${entryPrice}`);
      }
    } else {
      // Default: Use DB price
      const { data: market } = await supabase
        .from('markets')
        .select('current_price')
        .eq('id', market_id)
        .single();
      entryPrice = market ? Number(market.current_price) : 0;
    }

    if (!entryPrice) {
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
      console.error('Error deducting balance:', walletError);
      return new Response(
        JSON.stringify({ error: 'Failed to deduct balance' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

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
      await supabase
        .from('wallets')
        .update({ 
          [balanceColumn]: balance,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);
      
      console.error('Error creating trade:', tradeError);
      return new Response(
        JSON.stringify({ error: 'Failed to create trade' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Trade placed: ${trade.id} | Entry: $${entryPrice} | Amount: $${amount} | Direction: ${direction}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        trade,
        entry_price: entryPrice,
        new_balance: newBalance
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in place-trade function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
