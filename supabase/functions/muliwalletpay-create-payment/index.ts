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

const MULIWALLETPAY_BASE_URL = 'https://adwtrqqrlniidweympiz.supabase.co/functions/v1'

interface PaymentRequest {
  amount: number
  currency?: string
  network?: string
}

Deno.serve(async (req) => {
  const logger = createLogger('muliwalletpay-create-payment');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/muliwalletpay-create-payment', extractHeaders(req));

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  // Apply persistent rate limiting for financial operations
  const { result: rateLimitResult, identifier } = await applyRateLimitPersistent(req, null, RATE_LIMIT_CONFIGS.financial);
  
  if (!rateLimitResult.allowed) {
    logger.warn('Rate limit exceeded', { identifier, retry_after: rateLimitResult.retryAfter });
    await logBlockedRequest('/muliwalletpay-create-payment', identifier, RATE_LIMIT_CONFIGS.financial, rateLimitResult, req, null);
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

    // Get the authenticated user using getClaims for ES256 compatibility
    const token = authHeader!.replace('Bearer ', '');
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
      logger.error('Transaction creation error', txError);
      return new Response(
        JSON.stringify({ error: 'Failed to create transaction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    logger.info('Transaction created', { transaction_id: transaction.id });

    // Get base URL for callbacks
    const origin = req.headers.get('origin') || 'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app'
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    
    // Get MuliWalletPay API credentials - prefer settings from admin panel, fallback to env vars
    const apiKey = (gatewaySettings as any)?.api_key || Deno.env.get('MULIWALLETPAY_API_KEY')
    const secretKey = (gatewaySettings as any)?.secret_key || Deno.env.get('MULIWALLETPAY_SECRET_KEY')

    if (!apiKey || !secretKey) {
      logger.error('MuliWalletPay API credentials not configured');
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured. Please contact admin.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get webhook callback URL from environment variable or use edge function endpoint
    const callbackUrl = Deno.env.get('MULIWALLETPAY_CALLBACK_URL') 
      || `${supabaseUrl}/functions/v1/muliwalletpay-webhook`

    // Create payment with MuliWalletPay API
    logger.info('Creating MuliWalletPay payment', { amount, currency, network, transaction_id: transaction.id });
    
    const paymentPayload = {
      amount: amount,
      token: currency || gatewaySettings.default_currency || 'USDT',
      network: network || gatewaySettings.default_network || 'tron',
      order_id: transaction.id,
      customer_email: userEmail,
      customer_name: userEmail.split('@')[0],
      callback_url: callbackUrl,
      metadata: {
        user_id: userId,
        transaction_id: transaction.id,
      },
    }
    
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

    if (!paymentResponse.ok || !paymentData.success) {
      logger.error('MuliWalletPay API error', null, { response: paymentData });
      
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

    logger.info('Payment created successfully', { 
      transaction_id: transaction.id, 
      payment_id: paymentData.payment_id 
    });

    // Normalize checkout URL to a valid hosted BlinkPay page
    const rawPaymentUrl = typeof paymentData.payment_url === 'string' ? paymentData.payment_url.trim() : '';
    const fallbackPaymentPath = paymentData.payment_id ? `/pay/${paymentData.payment_id}` : '';

    let paymentUrl = rawPaymentUrl;

    if (!paymentUrl && fallbackPaymentPath) {
      paymentUrl = `https://blinkpay.cc${fallbackPaymentPath}`;
    } else if (paymentUrl.startsWith('/')) {
      paymentUrl = `https://blinkpay.cc${paymentUrl}`;
    } else {
      try {
        const parsedUrl = new URL(paymentUrl);
        const isPreviewAppPayRoute =
          (parsedUrl.hostname.endsWith('.lovable.app') || parsedUrl.hostname.endsWith('.lovableproject.com')) &&
          parsedUrl.pathname.startsWith('/pay/');

        if (isPreviewAppPayRoute) {
          paymentUrl = `https://blinkpay.cc${parsedUrl.pathname}`;
        }
      } catch (_err) {
        if (fallbackPaymentPath) {
          paymentUrl = `https://blinkpay.cc${fallbackPaymentPath}`;
        }
      }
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
