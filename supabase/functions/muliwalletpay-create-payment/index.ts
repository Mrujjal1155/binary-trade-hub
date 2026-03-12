import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createLogger, extractHeaders } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { 
  applyRateLimitPersistent, 
  RATE_LIMIT_CONFIGS, 
  createRateLimitResponse, 
  getRateLimitHeaders,
  logBlockedRequest
} from "../_shared/rateLimit.ts";

// BlinkPay API base URL (from official docs: blinkpay.cc/docs)
const BLINKPAY_BASE_URL = 'https://adwtrqqrlniidweympiz.supabase.co/functions/v1'

interface PaymentRequest {
  amount: number
  currency?: string
  network?: string
}

Deno.serve(async (req) => {
  const logger = createLogger('blinkpay-create-payment');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/blinkpay-create-payment', extractHeaders(req));

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  // Rate limiting
  const { result: rateLimitResult, identifier } = await applyRateLimitPersistent(req, null, RATE_LIMIT_CONFIGS.financial);
  
  if (!rateLimitResult.allowed) {
    logger.warn('Rate limit exceeded', { identifier, retry_after: rateLimitResult.retryAfter });
    await logBlockedRequest('/blinkpay-create-payment', identifier, RATE_LIMIT_CONFIGS.financial, rateLimitResult, req, null);
    return createRateLimitResponse(rateLimitResult, corsHeaders);
  }

  try {
    // Verify authorization
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      logger.warn('Authorization header missing');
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
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: userError } = await supabase.auth.getClaims(token)
    
    if (userError || !claimsData?.claims) {
      logger.error('Auth error', userError);
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const user = { id: claimsData.claims.sub as string, email: (claimsData.claims.email as string) || '' };
    logger.setUserId(user.id);
    logger.info('User authenticated', { email: user.email });

    const userId = user.id
    const userEmail = user.email

    // Parse request body
    const { amount, currency = 'USDT', network = 'tron' }: PaymentRequest = await req.json()

    logger.info('Payment request received', { amount, currency, network });

    // Validate amount
    if (!amount || amount < 1) {
      logger.warn('Invalid payment amount', { amount });
      return new Response(
        JSON.stringify({ error: 'Invalid amount. Must be at least $1' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get gateway settings using service role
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
      api_key?: string
      secret_key?: string
    } | null
    
    if (!gatewaySettings?.enabled) {
      logger.warn('BlinkPay gateway disabled');
      return new Response(
        JSON.stringify({ error: 'BlinkPay gateway is currently disabled' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const minDeposit = gatewaySettings.min_deposit || 10
    const maxDeposit = gatewaySettings.max_deposit || 10000

    if (amount < minDeposit || amount > maxDeposit) {
      logger.warn('Amount outside limits', { amount, min: minDeposit, max: maxDeposit });
      return new Response(
        JSON.stringify({ error: `Amount must be between $${minDeposit} and $${maxDeposit}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create pending transaction
    const { data: transaction, error: txError } = await adminClient
      .from('transactions')
      .insert({
        user_id: userId,
        type: 'deposit',
        amount: amount,
        status: 'pending',
        payment_method: 'muliwalletpay', // DB key kept for backward compatibility
        network: network.toUpperCase(),
      })
      .select()
      .single()

    if (txError) {
      logger.error('Transaction creation error', txError);
      return new Response(
        JSON.stringify({ error: 'Failed to create transaction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    logger.info('Transaction created', { transaction_id: transaction.id });

    // Get API credentials - prefer admin panel settings, fallback to env vars
    const apiKey = gatewaySettings.api_key || Deno.env.get('MULIWALLETPAY_API_KEY') // Legacy env var name
    const secretKey = gatewaySettings.secret_key || Deno.env.get('MULIWALLETPAY_SECRET_KEY') // Legacy env var name

    if (!apiKey || !secretKey) {
      logger.error('BlinkPay API credentials not configured');
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured. Please contact admin.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Build callback & return URLs
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const callbackUrl = Deno.env.get('MULIWALLETPAY_CALLBACK_URL') 
      || `${supabaseUrl}/functions/v1/muliwalletpay-webhook`

    const requestOrigin = req.headers.get('origin') || 'https://binarytrade26.lovable.app'
    const returnUrl = `${requestOrigin}/crypto-status?gateway=muliwalletpay&transactionId=${transaction.id}`

    // Create payment via BlinkPay API (per official docs: blinkpay.cc/docs)
    // Required: amount, token, order_id
    // Optional: network, callback_url, return_url, customer_email, customer_name, metadata
    const paymentPayload = {
      amount: amount,
      token: currency || gatewaySettings.default_currency || 'USDT',
      network: network || gatewaySettings.default_network || 'tron',
      order_id: transaction.id,
      customer_email: userEmail,
      customer_name: userEmail.split('@')[0],
      callback_url: callbackUrl,
      return_url: returnUrl,
      metadata: {
        user_id: userId,
        transaction_id: transaction.id,
      },
    }

    logger.info('Creating BlinkPay payment', { 
      amount, 
      token: paymentPayload.token, 
      network: paymentPayload.network, 
      transaction_id: transaction.id 
    });
    
    // POST to gateway-create-payment with x-api-key and x-api-secret headers
    const paymentResponse = await fetch(`${BLINKPAY_BASE_URL}/gateway-create-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'x-api-secret': secretKey,
      },
      body: JSON.stringify(paymentPayload),
    })

    const paymentData = await paymentResponse.json()

    if (!paymentResponse.ok || !paymentData.success) {
      logger.error('BlinkPay API error', null, { response: paymentData });
      
      // Mark transaction as failed
      await adminClient
        .from('transactions')
        .update({ status: 'rejected', admin_note: 'BlinkPay API error: ' + (paymentData.error || 'Unknown error') })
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

    logger.info('Payment created successfully', { 
      transaction_id: transaction.id, 
      payment_id: paymentData.payment_id 
    });

    // Normalize payment URL - ensure it points to blinkpay.cc
    let paymentUrl = ''
    const rawUrl = typeof paymentData.payment_url === 'string' ? paymentData.payment_url.trim() : ''

    if (rawUrl) {
      try {
        const parsed = new URL(rawUrl)
        // If the URL points to a lovable preview or relative path, rewrite to blinkpay.cc
        if (parsed.hostname.endsWith('.lovable.app') || parsed.hostname.endsWith('.lovableproject.com')) {
          paymentUrl = `https://blinkpay.cc${parsed.pathname}`
        } else {
          paymentUrl = rawUrl
        }
      } catch {
        // Relative path
        paymentUrl = rawUrl.startsWith('/') ? `https://blinkpay.cc${rawUrl}` : rawUrl
      }
    } else if (paymentData.payment_id) {
      paymentUrl = `https://blinkpay.cc/pay/${paymentData.payment_id}`
    }

    return new Response(
      JSON.stringify({
        success: true,
        payment_id: paymentData.payment_id,
        payment_url: paymentUrl,
        payment_address: paymentData.payment_address,
        qr_code_url: paymentData.qr_code_url,
        amount: paymentData.amount,
        token: paymentData.token,
        network: paymentData.network,
        expires_at: paymentData.expires_at,
        transaction_id: transaction.id,
      }),
      { 
        headers: { 
          ...corsHeaders, 
          ...getRateLimitHeaders(rateLimitResult),
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
    logger.error('Payment creation error', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})