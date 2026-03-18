import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.93.1'
import { getCorsHeaders } from "../_shared/cors.ts";

interface VerifyRequest {
  transactionId: string;
  ajkerpayTransactionId: string;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const rawBody = await req.text()
    
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Load API keys from platform_settings first, fallback to env vars
    const { data: gatewaySettingsData } = await supabaseAdmin
      .from('platform_settings')
      .select('value')
      .eq('key', 'ajkerpay_gateway')
      .maybeSingle()

    const gwSettings = gatewaySettingsData?.value as { api_key?: string; secret_key?: string; brand_key?: string; usd_to_bdt_rate?: number } | null

    const apiKey = gwSettings?.api_key || Deno.env.get('AJKERPAY_API_KEY')
    const secretKey = gwSettings?.secret_key || Deno.env.get('AJKERPAY_SECRET_KEY')
    const brandKey = gwSettings?.brand_key || Deno.env.get('AJKERPAY_BRAND_KEY')

    if (!apiKey || !secretKey || !brandKey) {
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // User-initiated verification request
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const token = authHeader!.replace('Bearer ', '');
    const { data: claimsData, error: userError } = await supabase.auth.getClaims(token)
    if (userError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = claimsData.claims.sub as string
    const body: VerifyRequest = JSON.parse(rawBody)
    const transactionId = body.transactionId
    const ajkerpayTransactionId = body.ajkerpayTransactionId || ''

    if (!transactionId) {
      return new Response(
        JSON.stringify({ error: 'Missing transaction ID' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get transaction - must belong to the authenticated user
    const { data: transaction, error: txError } = await supabaseAdmin
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .eq('user_id', userId)
      .maybeSingle()

    if (txError || !transaction) {
      return new Response(
        JSON.stringify({ error: 'Transaction not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (transaction.status === 'approved') {
      return new Response(
        JSON.stringify({ 
          success: true, 
          status: 'approved',
          amount: transaction.amount,
          message: 'Payment already credited' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (transaction.status !== 'pending') {
      return new Response(
        JSON.stringify({ 
          success: false, 
          status: transaction.status,
          message: 'Transaction was ' + transaction.status 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // If no ajkerpay transaction ID provided, return pending
    if (!ajkerpayTransactionId) {
      return new Response(
        JSON.stringify({
          success: true,
          status: 'pending',
          message: 'Payment is being processed. Please wait.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check for duplicate
    const { data: existingTx } = await supabaseAdmin
      .from('transactions')
      .select('id')
      .eq('external_transaction_id', ajkerpayTransactionId)
      .not('id', 'eq', transactionId)
      .maybeSingle()

    if (existingTx) {
      return new Response(
        JSON.stringify({ error: 'Duplicate transaction detected' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify with AjkerPay API
    const verifyResponse = await fetch('https://pay.ajkerpay.xyz/api/payment/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'API-KEY': apiKey,
        'SECRET-KEY': secretKey,
        'BRAND-KEY': brandKey,
      },
      body: JSON.stringify({ transaction_id: ajkerpayTransactionId }),
    })

    const verifyData = await verifyResponse.json()
    console.log('AjkerPay verify response:', verifyData)

    if (verifyData.status === 'COMPLETED') {
      // AjkerPay returns BDT amount, but transaction stores USD amount
      // Convert transaction USD amount to BDT for comparison
      const usdToBdtRate = gwSettings?.usd_to_bdt_rate || 128
      const expectedBdtAmount = transaction.amount * usdToBdtRate
      const verifiedAmount = parseFloat(verifyData.amount)
      
      // Allow 1 BDT tolerance for rounding
      if (verifiedAmount && Math.abs(verifiedAmount - expectedBdtAmount) > 1) {
        console.error('Amount mismatch', { expectedUsd: transaction.amount, expectedBdt: expectedBdtAmount, gotBdt: verifiedAmount, rate: usdToBdtRate });
        await supabaseAdmin
          .from('transactions')
          .update({
            status: 'rejected',
            external_transaction_id: ajkerpayTransactionId,
            processed_at: new Date().toISOString(),
            admin_note: `AjkerPay amount mismatch. Expected BDT: ${expectedBdtAmount}, Got BDT: ${verifiedAmount}`,
          })
          .eq('id', transactionId)

        return new Response(
          JSON.stringify({ success: false, status: 'rejected', message: 'Payment amount mismatch' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Approve and credit balance
      await supabaseAdmin
        .from('transactions')
        .update({
          status: 'approved',
          external_transaction_id: ajkerpayTransactionId,
          processed_at: new Date().toISOString(),
          admin_note: `AjkerPay verified. Method: ${verifyData.payment_method || 'N/A'}`,
        })
        .eq('id', transactionId)

      // Credit wallet
      await supabaseAdmin.rpc('increment_wallet_balance', {
        p_user_id: transaction.user_id,
        p_column: 'real_balance',
        p_amount: transaction.amount,
      })

      // Process referral commission
      try {
        await supabaseAdmin.rpc('process_deposit_commission', {
          p_user_id: transaction.user_id,
          p_deposit_amount: transaction.amount,
          p_transaction_id: transactionId,
        })
      } catch (err) {
        console.error('Commission error:', err)
      }

      return new Response(
        JSON.stringify({
          success: true,
          status: 'approved',
          amount: transaction.amount,
          message: 'Payment verified and credited',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (verifyData.status === 'PENDING') {
      await supabaseAdmin
        .from('transactions')
        .update({ external_transaction_id: ajkerpayTransactionId })
        .eq('id', transactionId)

      return new Response(
        JSON.stringify({
          success: true,
          status: 'pending',
          message: 'Payment is still processing',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else {
      await supabaseAdmin
        .from('transactions')
        .update({
          status: 'rejected',
          external_transaction_id: ajkerpayTransactionId,
          processed_at: new Date().toISOString(),
          admin_note: `AjkerPay: ${verifyData.message || verifyData.status || 'Failed'}`,
        })
        .eq('id', transactionId)

      return new Response(
        JSON.stringify({
          success: false,
          status: 'rejected',
          message: verifyData.message || 'Payment verification failed',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

  } catch (error) {
    console.error('AjkerPay verification error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})