import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { crypto } from "https://deno.land/std@0.177.0/crypto/mod.ts";
import { createLogger, extractHeaders } from "../_shared/logger.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-nowpayments-sig',
}

// Sort object keys recursively for HMAC signature
function sortObject(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.keys(obj).sort().reduce((result: Record<string, unknown>, key) => {
    const value = obj[key]
    result[key] = (value && typeof value === 'object' && !Array.isArray(value)) 
      ? sortObject(value as Record<string, unknown>) 
      : value
    return result
  }, {})
}

// Convert ArrayBuffer to hex string
function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

Deno.serve(async (req) => {
  const logger = createLogger('nowpayments-ipn-callback');
  
  logger.logRequest(req.method, '/nowpayments-ipn-callback', extractHeaders(req));

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Get IPN secret
    const ipnSecret = Deno.env.get('NOWPAYMENTS_IPN_SECRET')
    if (!ipnSecret) {
      logger.error('IPN secret not configured');
      logger.logResponse(500);
      return new Response(
        JSON.stringify({ error: 'IPN secret not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get signature from header
    const receivedSignature = req.headers.get('x-nowpayments-sig')
    if (!receivedSignature) {
      logger.warn('No signature in request');
      logger.logResponse(400);
      return new Response(
        JSON.stringify({ error: 'Missing signature' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse body
    const body = await req.text()
    const payload = JSON.parse(body)

    logger.info('IPN callback received', { 
      payment_id: payload.payment_id,
      payment_status: payload.payment_status,
      order_id: payload.order_id,
    });

    // Verify signature
    const signatureStartTime = Date.now();
    const sortedPayload = sortObject(payload)
    const sortedJson = JSON.stringify(sortedPayload)
    
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(ipnSecret),
      { name: "HMAC", hash: "SHA-512" },
      false,
      ["sign"]
    )
    const signature = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(sortedJson)
    )
    const computedSignature = bufferToHex(signature)

    logger.logPerformance('signature_verification', Date.now() - signatureStartTime);

    if (computedSignature !== receivedSignature) {
      logger.error('Signature mismatch', { 
        computed: computedSignature.substring(0, 20) + '...',
        received: receivedSignature.substring(0, 20) + '...',
      });
      logger.logResponse(400);
      return new Response(
        JSON.stringify({ error: 'Invalid signature' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    logger.info('Signature verified successfully');

    // Extract payment info
    const {
      payment_id,
      payment_status,
      order_id,
      price_amount,
      actually_paid,
      pay_currency,
      outcome_amount,
    } = payload

    if (!order_id) {
      logger.error('No order_id in payload');
      logger.logResponse(400);
      return new Response(
        JSON.stringify({ error: 'Missing order_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Initialize admin client
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get transaction
    const { data: transaction, error: txError } = await adminClient
      .from('transactions')
      .select('*')
      .eq('id', order_id)
      .maybeSingle()

    if (txError || !transaction) {
      logger.error('Transaction not found', { order_id, error: txError });
      logger.logResponse(404);
      return new Response(
        JSON.stringify({ error: 'Transaction not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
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
        JSON.stringify({ success: true, message: 'Already processed' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Process based on payment status
    // NOWPayments statuses: waiting, confirming, confirmed, sending, partially_paid, finished, failed, refunded, expired
    if (payment_status === 'finished' || payment_status === 'confirmed') {
      logger.info('Payment successful, updating transaction', { payment_status });
      
      // Payment successful
      await adminClient
        .from('transactions')
        .update({
          status: 'approved',
          external_transaction_id: payment_id?.toString(),
          processed_at: new Date().toISOString(),
          admin_note: `NOWPayments: ${pay_currency} payment. Actually paid: ${actually_paid}. Outcome: ${outcome_amount}`,
        })
        .eq('id', order_id)

      // Credit user's real balance
      const { data: wallet } = await adminClient
        .from('wallets')
        .select('real_balance')
        .eq('user_id', transaction.user_id)
        .single()

      const currentBalance = wallet?.real_balance || 0
      const newBalance = currentBalance + transaction.amount

      await adminClient
        .from('wallets')
        .update({ real_balance: newBalance })
        .eq('user_id', transaction.user_id)

      logger.info('Payment completed - balance updated', {
        order_id,
        previous_balance: currentBalance,
        new_balance: newBalance,
        amount: transaction.amount,
      });
      logger.logResponse(200);

      return new Response(
        JSON.stringify({ success: true, status: 'approved' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (payment_status === 'failed' || payment_status === 'expired' || payment_status === 'refunded') {
      logger.warn('Payment failed', { payment_status, order_id });
      
      // Payment failed
      await adminClient
        .from('transactions')
        .update({
          status: 'rejected',
          external_transaction_id: payment_id?.toString(),
          processed_at: new Date().toISOString(),
          admin_note: `NOWPayments: Payment ${payment_status}`,
        })
        .eq('id', order_id)

      logger.logResponse(200);
      return new Response(
        JSON.stringify({ success: true, status: 'rejected' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (payment_status === 'partially_paid') {
      logger.warn('Partial payment received', { 
        order_id,
        expected: price_amount,
        paid: actually_paid,
        currency: pay_currency,
      });
      
      // Partial payment - update note but keep pending
      await adminClient
        .from('transactions')
        .update({
          external_transaction_id: payment_id?.toString(),
          admin_note: `NOWPayments: Partially paid. Expected: $${price_amount}, Paid: ${actually_paid} ${pay_currency}`,
        })
        .eq('id', order_id)

      logger.logResponse(200);
      return new Response(
        JSON.stringify({ success: true, status: 'pending', message: 'Partially paid' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else {
      logger.info('Payment status update', { payment_status, order_id });
      
      // Still processing (waiting, confirming, sending)
      await adminClient
        .from('transactions')
        .update({
          external_transaction_id: payment_id?.toString(),
          admin_note: `NOWPayments: ${payment_status}`,
        })
        .eq('id', order_id)

      logger.logResponse(200);
      return new Response(
        JSON.stringify({ success: true, status: 'pending', payment_status }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

  } catch (error) {
    logger.error('IPN processing error', error);
    logger.logResponse(500);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
