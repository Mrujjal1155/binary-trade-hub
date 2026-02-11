import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createLogger, extractHeaders } from "../_shared/logger.ts";
import { 
  applyRateLimitPersistent, 
  RATE_LIMIT_CONFIGS, 
  createRateLimitResponse, 
  getRateLimitHeaders,
  logBlockedRequest
} from "../_shared/rateLimit.ts";

// Allowed origins - production and preview
const allowedOrigins = [
  'https://binarytrade26.lovable.app',
  'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app',
  'https://62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovableproject.com',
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

interface PaymentRequest {
  amount: number;
  payCurrency?: string;
}

Deno.serve(async (req) => {
  const logger = createLogger('nowpayments-create-invoice');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/nowpayments-create-invoice', extractHeaders(req));

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Apply persistent rate limiting for financial operations
  const { result: rateLimitResult, identifier } = await applyRateLimitPersistent(req, null, RATE_LIMIT_CONFIGS.financial);
  
  if (!rateLimitResult.allowed) {
    logger.warn('Rate limit exceeded', { identifier, retry_after: rateLimitResult.retryAfter });
    await logBlockedRequest('/nowpayments-create-invoice', identifier, RATE_LIMIT_CONFIGS.financial, rateLimitResult, req, null);
    return createRateLimitResponse(rateLimitResult, corsHeaders);
  }

  try {
    // Verify authorization
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      logger.warn('Authorization header missing');
      logger.logResponse(401);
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
      logger.error('Auth error', userError)
      logger.logResponse(401);
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const user = { id: claimsData.claims.sub as string, email: (claimsData.claims.email as string) || '' };
    logger.setUserId(user.id);
    logger.info('User authenticated', { email: user.email });

    const userId = user.id
    const userEmail = user.email || ''

    // Parse request body
    const { amount, payCurrency }: PaymentRequest = await req.json()

    logger.info('Payment request received', { amount, payCurrency });

    // Validate amount
    if (!amount || amount < 1) {
      logger.warn('Invalid amount', { amount });
      logger.logResponse(400);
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
      logger.warn('NOWPayments gateway is disabled');
      logger.logResponse(400);
      return new Response(
        JSON.stringify({ error: 'NOWPayments gateway is currently disabled' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const minDeposit = gatewaySettings.min_deposit || 10
    const maxDeposit = gatewaySettings.max_deposit || 10000

    if (amount < minDeposit || amount > maxDeposit) {
      logger.warn('Amount outside limits', { amount, minDeposit, maxDeposit });
      logger.logResponse(400);
      return new Response(
        JSON.stringify({ error: `Amount must be between $${minDeposit} and $${maxDeposit}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create pending transaction in database
    const startTime = Date.now();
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

    logger.logPerformance('create_transaction', Date.now() - startTime, { transaction_id: transaction?.id });

    if (txError) {
      logger.error('Transaction creation error', txError);
      logger.logResponse(500);
      return new Response(
        JSON.stringify({ error: 'Failed to create transaction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    logger.info('Transaction created', { transaction_id: transaction.id });

    // Get base URL for callbacks
    const originUrl = req.headers.get('origin') || 'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app'
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    
    // Get NOWPayments API key
    const apiKey = Deno.env.get('NOWPAYMENTS_API_KEY')

    if (!apiKey) {
      logger.error('NOWPayments API key not configured');
      logger.logResponse(500);
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured. Please contact admin.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get IPN callback URL from environment variable or use edge function endpoint
    const ipnCallbackUrl = Deno.env.get('NOWPAYMENTS_IPN_CALLBACK_URL') 
      || `${supabaseUrl}/functions/v1/nowpayments-ipn-callback`

    // Create invoice with NOWPayments API
    logger.info('Creating NOWPayments invoice', { amount, user_id: userId });
    
    const invoicePayload = {
      price_amount: amount,
      price_currency: 'usd',
      pay_currency: payCurrency || undefined,
      order_id: transaction.id,
      order_description: `Deposit for user ${userEmail}`,
      ipn_callback_url: ipnCallbackUrl,
      success_url: `${originUrl}/payment/success?transactionId=${transaction.id}`,
      cancel_url: `${originUrl}/payment/cancel?transactionId=${transaction.id}`,
    }
    
    logger.debug('Invoice payload', { payload: invoicePayload });
    
    const invoiceStartTime = Date.now();
    const invoiceResponse = await fetch('https://api.nowpayments.io/v1/invoice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify(invoicePayload),
    })

    const invoiceData = await invoiceResponse.json()
    logger.logPerformance('nowpayments_api_call', Date.now() - invoiceStartTime, { 
      status: invoiceResponse.status,
      has_url: !!invoiceData.invoice_url,
    });

    if (!invoiceResponse.ok || !invoiceData.invoice_url) {
      logger.error('NOWPayments API error', { 
        status: invoiceResponse.status, 
        response: invoiceData,
      });
      
      // Mark transaction as failed
      await adminClient
        .from('transactions')
        .update({ status: 'rejected', admin_note: 'Payment gateway error: ' + (invoiceData.message || 'Unknown error') })
        .eq('id', transaction.id)

      logger.logResponse(400);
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

    logger.info('Invoice created successfully', {
      invoice_id: invoiceData.id,
      transaction_id: transaction.id,
    });
    logger.logResponse(200);

    return new Response(
      JSON.stringify({
        success: true,
        invoice_url: invoiceData.invoice_url,
        transaction_id: transaction.id,
        invoice_id: invoiceData.id,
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
    logger.error('Invoice creation error', error);
    logger.logResponse(500);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
