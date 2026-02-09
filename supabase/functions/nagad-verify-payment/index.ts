import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { crypto } from "https://deno.land/std@0.177.0/crypto/mod.ts";
import { createLogger, extractHeaders } from "../_shared/logger.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, x-nagad-signature, x-signature, x-webhook-signature',
};

// Nagad API endpoints
const NAGAD_SANDBOX_URL = 'http://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs';
const NAGAD_LIVE_URL = 'https://api.mynagad.com/api/dfs';

// Verify HMAC-SHA256 signature for webhook requests
async function verifySignature(payload: string, signature: string, secret: string): Promise<boolean> {
  if (!signature || !secret) {
    return false;
  }
  
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    
    const signatureBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(payload)
    );
    
    const computedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Constant-time comparison to prevent timing attacks
    if (computedSignature.length !== signature.length) {
      return false;
    }
    
    let result = 0;
    for (let i = 0; i < computedSignature.length; i++) {
      result |= computedSignature.charCodeAt(i) ^ signature.charCodeAt(i);
    }
    
    return result === 0;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

Deno.serve(async (req) => {
  const logger = createLogger('nagad-verify-payment');
  
  logger.logRequest(req.method, '/nagad-verify-payment', extractHeaders(req));

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    let orderId: string = '';
    let paymentRefId: string | null = null;
    let status: string = 'Unknown';
    let amount: number | null = null;
    let isWebhook = false;
    let signatureVerified = false;

    // GET requests are user redirects - only mark for verification, don't auto-credit
    if (req.method === 'GET') {
      const url = new URL(req.url);
      orderId = url.searchParams.get('order_id') || '';
      paymentRefId = url.searchParams.get('payment_ref_id') || url.searchParams.get('paymentRefId') || null;
      status = url.searchParams.get('status') || 'Unknown';
      amount = parseFloat(url.searchParams.get('amount') || '0') || null;
      isWebhook = false;
      
      logger.info('GET request - user redirect', { orderId, status });
    } else {
      // POST requests could be webhooks - require signature verification
      isWebhook = true;
      const rawBody = await req.text();
      let body: Record<string, unknown>;
      
      try {
        body = JSON.parse(rawBody);
      } catch {
        logger.error('Invalid JSON payload');
        logger.logResponse(400);
        return new Response(
          JSON.stringify({ error: 'Invalid JSON payload' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      orderId = (body.order_id as string) || (body.orderId as string) || '';
      paymentRefId = (body.payment_ref_id as string) || (body.paymentRefId as string) || null;
      status = (body.status as string) || 'Unknown';
      amount = (body.amount as number) || null;

      logger.info('POST request - webhook', { orderId, status, paymentRefId });

      // Check for signature in headers
      const signature = req.headers.get('x-nagad-signature') || 
                       req.headers.get('x-signature') || 
                       req.headers.get('x-webhook-signature');
      
      const webhookSecret = Deno.env.get('NAGAD_WEBHOOK_SECRET');
      
      if (signature && webhookSecret) {
        const signatureStartTime = Date.now();
        signatureVerified = await verifySignature(rawBody, signature, webhookSecret);
        logger.logPerformance('signature_verification', Date.now() - signatureStartTime, { verified: signatureVerified });
        
        if (!signatureVerified) {
          logger.error('Webhook signature verification failed');
          logger.logResponse(401);
          return new Response(
            JSON.stringify({ error: 'Invalid signature' }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        logger.info('Webhook signature verified successfully');
      } else {
        logger.warn('No webhook signature provided, will verify via Nagad API');
      }
    }

    logger.info('Nagad verification', { orderId, paymentRefId, status, amount, isWebhook, signatureVerified });

    if (!orderId) {
      logger.error('No order ID provided');
      logger.logResponse(400);
      throw new Error('No order ID provided');
    }

    // Find the transaction by external_transaction_id
    const { data: transaction, error: txError } = await supabaseClient
      .from('transactions')
      .select('*')
      .eq('external_transaction_id', orderId)
      .eq('payment_method', 'nagad')
      .maybeSingle();

    if (txError) {
      logger.error('Transaction lookup error', txError);
      throw new Error('Failed to find transaction');
    }

    if (!transaction) {
      logger.error('Transaction not found', { orderId });
      logger.logResponse(404);
      throw new Error('Transaction not found');
    }

    logger.info('Transaction found', { 
      transaction_id: transaction.id,
      current_status: transaction.status,
      user_id: transaction.user_id,
    });

    // Check if already processed
    if (transaction.status !== 'pending') {
      logger.info('Transaction already processed', { status: transaction.status });
      logger.logResponse(200);
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Transaction already processed',
          status: transaction.status 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get Nagad settings for verification
    const { data: settingsData } = await supabaseClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'nagad_gateway')
      .maybeSingle();

    const nagadSettings = (settingsData?.value || {}) as Record<string, unknown>;
    const isLive = nagadSettings.environment === 'live';
    const baseUrl = isLive ? NAGAD_LIVE_URL : NAGAD_SANDBOX_URL;

    // CRITICAL SECURITY: Always verify payment with Nagad API before crediting
    let apiVerified = false;
    let verifiedAmount: number | null = null;

    if (paymentRefId && paymentRefId !== 'null') {
      try {
        const verifyUrl = `${baseUrl}/verify/payment/${paymentRefId}`;
        logger.info('Verifying with Nagad API', { url: verifyUrl });
        
        const verifyStartTime = Date.now();
        const verifyResponse = await fetch(verifyUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-KM-Api-Version': 'v-0.2.0',
          },
        });

        const verifyResult = await verifyResponse.json();
        logger.logPerformance('nagad_verify_api', Date.now() - verifyStartTime, { status: verifyResult.status });
        logger.debug('Nagad API verify result', { result: verifyResult });

        // Only trust the API response, not callback parameters
        if (verifyResult.status === 'Success') {
          apiVerified = true;
          status = 'Success';
          verifiedAmount = parseFloat(verifyResult.amount) || transaction.amount;
          
          // Validate amount matches transaction
          if (Math.abs(verifiedAmount - transaction.amount) > 0.01) {
            logger.error('Amount mismatch', { expected: transaction.amount, received: verifiedAmount });
            apiVerified = false;
            status = 'Failed';
          }
        } else {
          status = verifyResult.status || 'Failed';
        }
      } catch (verifyError) {
        logger.error('Nagad verification API error', verifyError);
        apiVerified = false;
      }
    }

    // SECURITY: Only credit balance if:
    // 1. Status is Success AND
    // 2. Either signature was verified OR API verification passed
    const shouldCredit = status === 'Success' && (signatureVerified || apiVerified);

    if (shouldCredit) {
      logger.info('Payment verified - crediting balance', {
        method: signatureVerified ? 'signature' : 'api',
      });
      
      // Update transaction to approved
      const { error: updateError } = await supabaseClient
        .from('transactions')
        .update({
          status: 'approved',
          processed_at: new Date().toISOString(),
          admin_note: signatureVerified ? 'Verified via webhook signature' : 'Verified via Nagad API',
        })
        .eq('id', transaction.id);

      if (updateError) {
        logger.error('Transaction update error', updateError);
        throw new Error('Failed to update transaction');
      }

      // Credit user's real balance
      const { data: wallet, error: walletError } = await supabaseClient
        .from('wallets')
        .select('real_balance')
        .eq('user_id', transaction.user_id)
        .single();

      if (walletError) {
        logger.error('Wallet lookup error', walletError);
        throw new Error('Failed to find user wallet');
      }

      const currentBalance = wallet.real_balance || 0;
      const newBalance = currentBalance + transaction.amount;

      const { error: balanceError } = await supabaseClient
        .from('wallets')
        .update({ 
          real_balance: newBalance,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', transaction.user_id);

      if (balanceError) {
        logger.error('Balance update error', balanceError);
        throw new Error('Failed to update balance');
      }

      logger.info('Nagad payment successful', { 
        orderId, 
        amount: transaction.amount, 
        previous_balance: currentBalance,
        new_balance: newBalance,
        verificationMethod: signatureVerified ? 'signature' : 'api'
      });
      logger.logResponse(200);

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Payment verified and balance updated',
          amount: transaction.amount,
          status: 'approved'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else if (status === 'Success' && !signatureVerified && !apiVerified) {
      // Status claims success but we couldn't verify - mark for manual review
      logger.warn('Payment claims success but verification failed - marking for manual review');
      
      await supabaseClient
        .from('transactions')
        .update({
          admin_note: 'SECURITY: Payment callback claims success but verification failed. Manual review required.',
        })
        .eq('id', transaction.id);

      logger.logResponse(200);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Payment pending verification',
          status: 'pending'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // Payment failed or cancelled
      logger.warn('Payment failed or cancelled', { status });
      
      const { error: updateError } = await supabaseClient
        .from('transactions')
        .update({
          status: 'rejected',
          admin_note: `Nagad payment ${status}`,
          processed_at: new Date().toISOString(),
        })
        .eq('id', transaction.id);

      if (updateError) {
        logger.error('Transaction update error', updateError);
      }

      logger.logResponse(200);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: `Payment ${status}`,
          status: 'rejected'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error: unknown) {
    logger.error('Nagad verification error', error);
    logger.logResponse(400);
    const errorMessage = error instanceof Error ? error.message : 'Verification failed';
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage
      }),
      { 
        status: 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
