import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// Nagad API endpoints
const NAGAD_SANDBOX_URL = 'http://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs';
const NAGAD_LIVE_URL = 'https://api.mynagad.com/api/dfs';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    let orderId: string;
    let paymentRefId: string | null = null;
    let status: string;
    let amount: number | null = null;

    // Handle both GET (redirect callback) and POST (webhook callback)
    if (req.method === 'GET') {
      const url = new URL(req.url);
      orderId = url.searchParams.get('order_id') || '';
      paymentRefId = url.searchParams.get('payment_ref_id') || url.searchParams.get('paymentRefId') || null;
      status = url.searchParams.get('status') || 'Unknown';
      amount = parseFloat(url.searchParams.get('amount') || '0') || null;
    } else {
      const body = await req.json();
      orderId = body.order_id || body.orderId || '';
      paymentRefId = body.payment_ref_id || body.paymentRefId || null;
      status = body.status || 'Unknown';
      amount = body.amount || null;
    }

    console.log('Nagad verification:', { orderId, paymentRefId, status, amount });

    if (!orderId) {
      throw new Error('No order ID provided');
    }

    // Find the transaction by external_transaction_id
    const { data: transaction, error: txError } = await supabaseClient
      .from('transactions')
      .select('*')
      .eq('external_transaction_id', orderId)
      .eq('payment_method', 'nagad')
      .maybeSingle();

    if (txError) {
      console.error('Transaction lookup error:', txError);
      throw new Error('Failed to find transaction');
    }

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    // Check if already processed
    if (transaction.status !== 'pending') {
      console.log('Transaction already processed:', transaction.status);
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Transaction already processed',
          status: transaction.status 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get Nagad settings for verification
    const { data: settingsData } = await supabaseClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'nagad_gateway')
      .maybeSingle();

    const nagadSettings = settingsData?.value || {};
    const isLive = nagadSettings.environment === 'live';
    const baseUrl = isLive ? NAGAD_LIVE_URL : NAGAD_SANDBOX_URL;

    // If we have a payment reference ID, verify with Nagad API
    if (paymentRefId && paymentRefId !== 'null') {
      try {
        const verifyUrl = `${baseUrl}/verify/payment/${paymentRefId}`;
        const verifyResponse = await fetch(verifyUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-KM-Api-Version': 'v-0.2.0',
          },
        });

        const verifyResult = await verifyResponse.json();
        console.log('Nagad verify result:', verifyResult);

        if (verifyResult.status === 'Success') {
          status = 'Success';
          amount = parseFloat(verifyResult.amount) || transaction.amount;
        } else {
          status = verifyResult.status || 'Failed';
        }
      } catch (verifyError) {
        console.error('Nagad verification API error:', verifyError);
        // Continue with the status from callback
      }
    }

    // Process based on status
    if (status === 'Success') {
      // Update transaction to approved
      const { error: updateError } = await supabaseClient
        .from('transactions')
        .update({
          status: 'approved',
          processed_at: new Date().toISOString(),
        })
        .eq('id', transaction.id);

      if (updateError) {
        console.error('Transaction update error:', updateError);
        throw new Error('Failed to update transaction');
      }

      // Credit user's real balance
      const { data: wallet, error: walletError } = await supabaseClient
        .from('wallets')
        .select('real_balance')
        .eq('user_id', transaction.user_id)
        .single();

      if (walletError) {
        console.error('Wallet lookup error:', walletError);
        throw new Error('Failed to find user wallet');
      }

      const newBalance = (wallet.real_balance || 0) + transaction.amount;

      const { error: balanceError } = await supabaseClient
        .from('wallets')
        .update({ 
          real_balance: newBalance,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', transaction.user_id);

      if (balanceError) {
        console.error('Balance update error:', balanceError);
        throw new Error('Failed to update balance');
      }

      console.log('Nagad payment successful:', { orderId, amount: transaction.amount, newBalance });

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Payment verified and balance updated',
          amount: transaction.amount,
          status: 'approved'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // Payment failed or cancelled
      const { error: updateError } = await supabaseClient
        .from('transactions')
        .update({
          status: 'rejected',
          admin_note: `Nagad payment ${status}`,
          processed_at: new Date().toISOString(),
        })
        .eq('id', transaction.id);

      if (updateError) {
        console.error('Transaction update error:', updateError);
      }

      return new Response(
        JSON.stringify({ 
          success: false, 
          message: `Payment ${status}`,
          status: 'rejected'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error: unknown) {
    console.error('Nagad verification error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Verification failed';
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage
      }),
      { 
        status: 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
