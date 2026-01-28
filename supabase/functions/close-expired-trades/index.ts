import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    // Use service role to bypass RLS
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Call the database function to close expired trades
    // This function implements the proper WIN/LOSS/REFUND logic:
    // - REFUND: when entry_price == exit_price (returns refund_percentage of amount)
    // - WIN (CALL): when exit_price > entry_price (returns amount + profit)
    // - WIN (PUT): when exit_price < entry_price (returns amount + profit)
    // - LOSS: otherwise (no return, amount already deducted)
    const { data, error } = await supabase.rpc('close_expired_trades');

    if (error) {
      console.error('Error closing expired trades:', error);
      throw error;
    }

    console.log('Successfully processed expired trades with WIN/LOSS/REFUND logic');

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Expired trades processed with proper outcome determination' 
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
