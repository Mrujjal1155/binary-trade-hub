import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.93.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface VerifyRequest {
  transactionId: string;
  nowpaybdTransactionId: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Verify authorization
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Initialize Supabase client with service role for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Initialize Supabase client with user token
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    // Verify JWT and get user
    const token = authHeader.replace('Bearer ', '')
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token)
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = claimsData.claims.sub as string

    // Parse request body
    const { transactionId, nowpaybdTransactionId }: VerifyRequest = await req.json()

    if (!transactionId || !nowpaybdTransactionId) {
      return new Response(
        JSON.stringify({ error: 'Missing transaction IDs' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get the transaction from database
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

    // Check if already processed
    if (transaction.status !== 'pending') {
      return new Response(
        JSON.stringify({ 
          success: true, 
          status: transaction.status,
          message: 'Transaction already processed' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check for duplicate external transaction ID
    const { data: existingTx } = await supabaseAdmin
      .from('transactions')
      .select('id')
      .eq('external_transaction_id', nowpaybdTransactionId)
      .not('id', 'eq', transactionId)
      .maybeSingle()

    if (existingTx) {
      return new Response(
        JSON.stringify({ error: 'Duplicate transaction detected' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify payment with NowPayBD
    const apiKey = Deno.env.get('NOWPAYBD_API_KEY')
    const secretKey = Deno.env.get('NOWPAYBD_SECRET_KEY')
    const brandKey = Deno.env.get('NOWPAYBD_BRAND_KEY')

    if (!apiKey || !secretKey || !brandKey) {
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const verifyResponse = await fetch('https://pay.nowpaybd.com/api/payment/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'API-KEY': apiKey,
        'SECRET-KEY': secretKey,
        'BRAND-KEY': brandKey,
      },
      body: JSON.stringify({
        transaction_id: nowpaybdTransactionId,
      }),
    })

    const verifyData = await verifyResponse.json()

    console.log('NowPayBD verify response:', verifyData)

    // Process based on payment status
    if (verifyData.status === 'COMPLETED') {
      // Update transaction to approved
      await supabaseAdmin
        .from('transactions')
        .update({
          status: 'approved',
          external_transaction_id: nowpaybdTransactionId,
          processed_at: new Date().toISOString(),
          admin_note: `NowPayBD payment verified. Method: ${verifyData.payment_method || 'N/A'}`,
        })
        .eq('id', transactionId)

      // Credit user's real balance
      const { data: wallet } = await supabaseAdmin
        .from('wallets')
        .select('real_balance')
        .eq('user_id', userId)
        .single()

      const currentBalance = wallet?.real_balance || 0
      const newBalance = currentBalance + transaction.amount

      await supabaseAdmin
        .from('wallets')
        .update({ real_balance: newBalance })
        .eq('user_id', userId)

      return new Response(
        JSON.stringify({
          success: true,
          status: 'approved',
          message: 'Payment verified and balance credited',
          amount: transaction.amount,
          new_balance: newBalance,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (verifyData.status === 'PENDING') {
      // Update external transaction ID but keep pending
      await supabaseAdmin
        .from('transactions')
        .update({
          external_transaction_id: nowpaybdTransactionId,
        })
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
      // Payment failed or error
      await supabaseAdmin
        .from('transactions')
        .update({
          status: 'rejected',
          external_transaction_id: nowpaybdTransactionId,
          processed_at: new Date().toISOString(),
          admin_note: `Payment failed: ${verifyData.message || verifyData.status || 'Unknown error'}`,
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
    console.error('Payment verification error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
