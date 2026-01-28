import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.93.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface PaymentRequest {
  amount: number;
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

    // Initialize Supabase client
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
    const userEmail = claimsData.claims.email as string

    // Get user profile for name
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle()

    // Parse request body
    const { amount }: PaymentRequest = await req.json()

    // Validate amount
    if (!amount || amount < 10 || amount > 10000) {
      return new Response(
        JSON.stringify({ error: 'Invalid amount. Must be between 10 and 10000' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get payment gateway settings
    const { data: settings } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'payment_gateway')
      .maybeSingle()

    const gatewaySettings = settings?.value as { nowpaybd_enabled?: boolean; min_deposit?: number; max_deposit?: number } | null
    
    if (!gatewaySettings?.nowpaybd_enabled) {
      return new Response(
        JSON.stringify({ error: 'NowPayBD payment gateway is currently disabled' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const minDeposit = gatewaySettings.min_deposit || 10
    const maxDeposit = gatewaySettings.max_deposit || 10000

    if (amount < minDeposit || amount > maxDeposit) {
      return new Response(
        JSON.stringify({ error: `Amount must be between $${minDeposit} and $${maxDeposit}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create pending transaction in database
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        type: 'deposit',
        amount: amount,
        status: 'pending',
        payment_method: 'nowpaybd',
        network: 'NowPayBD',
      })
      .select()
      .single()

    if (txError) {
      console.error('Transaction creation error:', txError)
      return new Response(
        JSON.stringify({ error: 'Failed to create transaction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get base URL for callbacks
    const origin = req.headers.get('origin') || 'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app'
    
    // Call NowPayBD API to create payment
    const apiKey = Deno.env.get('NOWPAYBD_API_KEY')
    const secretKey = Deno.env.get('NOWPAYBD_SECRET_KEY')
    const brandKey = Deno.env.get('NOWPAYBD_BRAND_KEY')

    if (!apiKey || !secretKey || !brandKey) {
      console.error('NowPayBD API keys not configured')
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const paymentResponse = await fetch('https://pay.nowpaybd.com/api/payment/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'API-KEY': apiKey,
        'SECRET-KEY': secretKey,
        'BRAND-KEY': brandKey,
      },
      body: JSON.stringify({
        cus_name: profile?.full_name || 'User',
        cus_email: userEmail,
        amount: amount.toString(),
        success_url: `${origin}/payment/success?transactionId=${transaction.id}`,
        cancel_url: `${origin}/payment/cancel?transactionId=${transaction.id}`,
        meta_data: {
          transaction_id: transaction.id,
          user_id: userId,
        },
      }),
    })

    const paymentData = await paymentResponse.json()

    if (!paymentData.status || !paymentData.payment_url) {
      console.error('NowPayBD API error:', paymentData)
      
      // Mark transaction as failed
      await supabase
        .from('transactions')
        .update({ status: 'rejected', admin_note: 'Payment gateway error' })
        .eq('id', transaction.id)

      return new Response(
        JSON.stringify({ error: paymentData.message || 'Failed to create payment' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({
        success: true,
        payment_url: paymentData.payment_url,
        transaction_id: transaction.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Payment creation error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
