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

interface PaymentRequest {
  amount: number;
  bdt_amount?: number;
  usd_to_bdt_rate?: number;
}

Deno.serve(async (req) => {
  const logger = createLogger('ajkerpay-create-payment');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/ajkerpay-create-payment', extractHeaders(req));

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const { result: rateLimitResult, identifier } = await applyRateLimitPersistent(req, null, RATE_LIMIT_CONFIGS.financial);
  
  if (!rateLimitResult.allowed) {
    logger.warn('Rate limit exceeded', { identifier, retry_after: rateLimitResult.retryAfter });
    await logBlockedRequest('/ajkerpay-create-payment', identifier, RATE_LIMIT_CONFIGS.financial, rateLimitResult, req, null);
    return createRateLimitResponse(rateLimitResult, corsHeaders);
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      logger.warn('Authorization header missing');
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

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', userId)
      .maybeSingle()

    const { amount, bdt_amount, usd_to_bdt_rate }: PaymentRequest = await req.json()

    logger.info('Payment request received', { amount });

    if (!amount || amount < 1 || amount > 100000) {
      logger.warn('Invalid payment amount', { amount });
      return new Response(
        JSON.stringify({ error: 'Invalid amount' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: settings } = await adminClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'ajkerpay_gateway')
      .maybeSingle()

    const gatewaySettings = settings?.value as { enabled?: boolean; min_deposit?: number; max_deposit?: number; currency?: string; usd_to_bdt_rate?: number; api_key?: string; secret_key?: string; brand_key?: string } | null
    
    if (!gatewaySettings?.enabled) {
      logger.warn('AjkerPay gateway disabled');
      return new Response(
        JSON.stringify({ error: 'AjkerPay payment gateway is currently disabled' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const minDeposit = gatewaySettings.min_deposit || 10
    const maxDeposit = gatewaySettings.max_deposit || 50000
    const serverRate = gatewaySettings.usd_to_bdt_rate || 128

    if (amount < minDeposit || amount > maxDeposit) {
      logger.warn('Amount outside limits', { amount, min: minDeposit, max: maxDeposit });
      return new Response(
        JSON.stringify({ error: `Amount must be between $${minDeposit} and $${maxDeposit}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Convert USD to BDT using server-side rate (don't trust client rate)
    const bdtAmount = Math.round(amount * serverRate)

    const { data: transaction, error: txError } = await adminClient
      .from('transactions')
      .insert({
        user_id: userId,
        type: 'deposit',
        amount: amount,
        status: 'pending',
        payment_method: 'ajkerpay',
        network: 'AjkerPay',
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

    const reqOrigin = req.headers.get('origin') || 'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app'
    
    const apiKey = gatewaySettings?.api_key || Deno.env.get('AJKERPAY_API_KEY')
    const secretKey = gatewaySettings?.secret_key || Deno.env.get('AJKERPAY_SECRET_KEY')
    const brandKey = gatewaySettings?.brand_key || Deno.env.get('AJKERPAY_BRAND_KEY')

    if (!apiKey || !secretKey || !brandKey) {
      logger.error('AjkerPay API keys not configured');
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured. Please contact admin.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    logger.info('Creating AjkerPay payment', { amount_usd: amount, amount_bdt: bdtAmount, rate: serverRate, transaction_id: transaction.id });

    const paymentResponse = await fetch('https://pay.ajkerpay.xyz/api/payment/create', {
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
        amount: bdtAmount.toString(),
        success_url: `${reqOrigin}/payment/success?gateway=ajkerpay&txId=${transaction.id}`,
        cancel_url: `${reqOrigin}/payment/cancel?transactionId=${transaction.id}`,
        meta_data: JSON.stringify({
          transaction_id: transaction.id,
          user_id: userId,
        }),
      }),
    })

    const paymentData = await paymentResponse.json()

    if (!paymentData.status || !paymentData.payment_url) {
      logger.error('AjkerPay API error', null, { response: paymentData });
      
      await adminClient
        .from('transactions')
        .update({ status: 'rejected', admin_note: 'AjkerPay gateway error: ' + (paymentData.message || 'Unknown') })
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