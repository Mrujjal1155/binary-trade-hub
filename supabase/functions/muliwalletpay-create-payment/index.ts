import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
};

const MULIWALLETPAY_BASE_URL = 'https://adwtrqqrlniidweympiz.supabase.co/functions/v1'

interface PaymentRequest {
  amount: number
  currency?: string
  network?: string
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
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

    // Initialize Supabase client with user's auth
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    // Get the authenticated user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      console.error('Auth error:', userError)
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = user.id
    const userEmail = user.email || ''

    // Parse request body
    const { amount, currency = 'USDT', network = 'tron' }: PaymentRequest = await req.json()

    // Validate amount
    if (!amount || amount < 1) {
      return new Response(
        JSON.stringify({ error: 'Invalid amount. Must be at least $1' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get payment gateway settings using service role
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: settings } = await adminClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'muliwalletpay_gateway')
      .maybeSingle()

    const gatewaySettings = settings?.value as { 
      enabled?: boolean
      min_deposit?: number
      max_deposit?: number
      default_currency?: string
      default_network?: string
    } | null
    
    if (!gatewaySettings?.enabled) {
      return new Response(
        JSON.stringify({ error: 'MuliWalletPay gateway is currently disabled' }),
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
    const { data: transaction, error: txError } = await adminClient
      .from('transactions')
      .insert({
        user_id: userId,
        type: 'deposit',
        amount: amount,
        status: 'pending',
        payment_method: 'muliwalletpay',
        network: network.toUpperCase(),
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    
    // Get MuliWalletPay API credentials
    const apiKey = Deno.env.get('MULIWALLETPAY_API_KEY')
    const secretKey = Deno.env.get('MULIWALLETPAY_SECRET_KEY')

    if (!apiKey || !secretKey) {
      console.error('MuliWalletPay API credentials not configured')
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured. Please contact admin.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get webhook callback URL from environment variable or use edge function endpoint
    const callbackUrl = Deno.env.get('MULIWALLETPAY_CALLBACK_URL') 
      || `${supabaseUrl}/functions/v1/muliwalletpay-webhook`

    // Create payment with MuliWalletPay API
    console.log('Creating MuliWalletPay payment for amount:', amount, 'user:', userId)
    
    const paymentPayload = {
      amount: amount,
      token: currency || gatewaySettings.default_currency || 'USDT',
      network: network || gatewaySettings.default_network || 'tron',
      order_id: transaction.id,
      description: `Deposit for user ${userEmail}`,
      customer_email: userEmail,
      callback_url: callbackUrl,
      success_url: `${origin}/crypto-status?transactionId=${transaction.id}`,
      cancel_url: `${origin}/payment/cancel?transactionId=${transaction.id}`,
      metadata: {
        user_id: userId,
        transaction_id: transaction.id,
      },
    }
    
    console.log('Payment payload:', JSON.stringify(paymentPayload))
    
    const paymentResponse = await fetch(`${MULIWALLETPAY_BASE_URL}/gateway-create-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'x-api-secret': secretKey,
      },
      body: JSON.stringify(paymentPayload),
    })

    const paymentData = await paymentResponse.json()
    console.log('MuliWalletPay API response status:', paymentResponse.status)
    console.log('MuliWalletPay API response:', JSON.stringify(paymentData))

    if (!paymentResponse.ok || !paymentData.success) {
      console.error('MuliWalletPay API error:', JSON.stringify(paymentData))
      
      // Mark transaction as failed
      await adminClient
        .from('transactions')
        .update({ status: 'rejected', admin_note: 'Payment gateway error: ' + (paymentData.error || 'Unknown error') })
        .eq('id', transaction.id)

      return new Response(
        JSON.stringify({ error: paymentData.error || 'Failed to create payment' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Update transaction with payment ID
    await adminClient
      .from('transactions')
      .update({ external_transaction_id: paymentData.payment_id?.toString() })
      .eq('id', transaction.id)

    return new Response(
      JSON.stringify({
        success: true,
        payment_id: paymentData.payment_id,
        payment_url: paymentData.payment_url,
        payment_address: paymentData.payment_address,
        qr_code_url: paymentData.qr_code_url,
        amount: paymentData.amount,
        token: paymentData.token,
        network: paymentData.network,
        expires_at: paymentData.expires_at,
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
