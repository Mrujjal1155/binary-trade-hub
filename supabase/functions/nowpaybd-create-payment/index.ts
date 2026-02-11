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
}

Deno.serve(async (req) => {
  const logger = createLogger('nowpaybd-create-payment');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/nowpaybd-create-payment', extractHeaders(req));

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Apply persistent rate limiting for financial operations
  const { result: rateLimitResult, identifier } = await applyRateLimitPersistent(req, null, RATE_LIMIT_CONFIGS.financial);
  
  if (!rateLimitResult.allowed) {
    logger.warn('Rate limit exceeded', { identifier, retry_after: rateLimitResult.retryAfter });
    await logBlockedRequest('/nowpaybd-create-payment', identifier, RATE_LIMIT_CONFIGS.financial, rateLimitResult, req, null);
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
      logger.error('Auth error', userError)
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

    // Get user profile for name
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle()

    // Parse request body
    const { amount }: PaymentRequest = await req.json()

    logger.info('Payment request received', { amount });

    // Validate amount
    if (!amount || amount < 10 || amount > 10000) {
      logger.warn('Invalid payment amount', { amount });
      return new Response(
        JSON.stringify({ error: 'Invalid amount. Must be between 10 and 10000' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get payment gateway settings using service role for reading settings
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: settings } = await adminClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'payment_gateway')
      .maybeSingle()

    const gatewaySettings = settings?.value as { nowpaybd_enabled?: boolean; min_deposit?: number; max_deposit?: number } | null
    
    if (!gatewaySettings?.nowpaybd_enabled) {
      logger.warn('NowPayBD gateway disabled');
      return new Response(
        JSON.stringify({ error: 'NowPayBD payment gateway is currently disabled' }),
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

    // Create pending transaction in database using service role
    const { data: transaction, error: txError } = await adminClient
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
      logger.error('Transaction creation error', txError);
      return new Response(
        JSON.stringify({ error: 'Failed to create transaction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    logger.info('Transaction created', { transaction_id: transaction.id });

    // Get base URL for callbacks
    const origin = req.headers.get('origin') || 'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app'
    
    // Call NowPayBD API to create payment
    const apiKey = Deno.env.get('NOWPAYBD_API_KEY')
    const secretKey = Deno.env.get('NOWPAYBD_SECRET_KEY')
    const brandKey = Deno.env.get('NOWPAYBD_BRAND_KEY')

    if (!apiKey || !secretKey || !brandKey) {
      logger.error('NowPayBD API keys not configured');
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured. Please contact admin.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    logger.info('Creating NowPayBD payment', { amount, transaction_id: transaction.id });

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
      logger.error('NowPayBD API error', null, { response: paymentData });
      
      // Mark transaction as failed
      await adminClient
        .from('transactions')
        .update({ status: 'rejected', admin_note: 'Payment gateway error' })
        .eq('id', transaction.id)

      return new Response(
        JSON.stringify({ error: paymentData.message || 'Failed to create payment' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    logger.info('Payment created successfully', { 
      transaction_id: transaction.id, 
      payment_url: paymentData.payment_url 
    });

    return new Response(
      JSON.stringify({
        success: true,
        payment_url: paymentData.payment_url,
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
