import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

interface PaymentRequest {
  amount: number;
  payCurrency?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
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
    const { amount, payCurrency }: PaymentRequest = await req.json()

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
      .eq('key', 'nowpayments_gateway')
      .maybeSingle()

    const gatewaySettings = settings?.value as { 
      enabled?: boolean; 
      min_deposit?: number; 
      max_deposit?: number;
      default_currency?: string;
    } | null
    
    if (!gatewaySettings?.enabled) {
      return new Response(
        JSON.stringify({ error: 'NOWPayments gateway is currently disabled' }),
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
        payment_method: 'nowpayments',
        network: payCurrency || gatewaySettings.default_currency || 'USDT',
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
    
    // Get NOWPayments API key
    const apiKey = Deno.env.get('NOWPAYMENTS_API_KEY')

    if (!apiKey) {
      console.error('NOWPayments API key not configured')
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured. Please contact admin.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get IPN callback URL from environment variable or use edge function endpoint
    const ipnCallbackUrl = Deno.env.get('NOWPAYMENTS_IPN_CALLBACK_URL') 
      || `${supabaseUrl}/functions/v1/nowpayments-ipn-callback`

    // Create invoice with NOWPayments API
    console.log('Creating NOWPayments invoice for amount:', amount, 'user:', userId)
    
    const invoicePayload = {
      price_amount: amount,
      price_currency: 'usd',
      pay_currency: payCurrency || undefined,
      order_id: transaction.id,
      order_description: `Deposit for user ${userEmail}`,
      ipn_callback_url: ipnCallbackUrl,
      success_url: `${origin}/payment/success?transactionId=${transaction.id}`,
      cancel_url: `${origin}/payment/cancel?transactionId=${transaction.id}`,
    }
    
    console.log('Invoice payload:', JSON.stringify(invoicePayload))
    
    const invoiceResponse = await fetch('https://api.nowpayments.io/v1/invoice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify(invoicePayload),
    })

    const invoiceData = await invoiceResponse.json()
    console.log('NOWPayments API response status:', invoiceResponse.status)
    console.log('NOWPayments API response:', JSON.stringify(invoiceData))

    if (!invoiceResponse.ok || !invoiceData.invoice_url) {
      console.error('NOWPayments API error:', JSON.stringify(invoiceData))
      
      // Mark transaction as failed
      await adminClient
        .from('transactions')
        .update({ status: 'rejected', admin_note: 'Payment gateway error: ' + (invoiceData.message || 'Unknown error') })
        .eq('id', transaction.id)

      return new Response(
        JSON.stringify({ error: invoiceData.message || 'Failed to create invoice' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Update transaction with invoice ID
    await adminClient
      .from('transactions')
      .update({ external_transaction_id: invoiceData.id?.toString() })
      .eq('id', transaction.id)

    return new Response(
      JSON.stringify({
        success: true,
        invoice_url: invoiceData.invoice_url,
        transaction_id: transaction.id,
        invoice_id: invoiceData.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Invoice creation error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
