import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { crypto } from "https://deno.land/std@0.177.0/crypto/mod.ts";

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
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Get IPN secret
    const ipnSecret = Deno.env.get('NOWPAYMENTS_IPN_SECRET')
    if (!ipnSecret) {
      console.error('IPN secret not configured')
      return new Response(
        JSON.stringify({ error: 'IPN secret not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get signature from header
    const receivedSignature = req.headers.get('x-nowpayments-sig')
    if (!receivedSignature) {
      console.error('No signature in request')
      return new Response(
        JSON.stringify({ error: 'Missing signature' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse body
    const body = await req.text()
    const payload = JSON.parse(body)

    // Verify signature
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

    if (computedSignature !== receivedSignature) {
      console.error('Signature mismatch')
      console.log('Computed:', computedSignature)
      console.log('Received:', receivedSignature)
      return new Response(
        JSON.stringify({ error: 'Invalid signature' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('IPN Payload:', payload)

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
      console.error('No order_id in payload')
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
      console.error('Transaction not found:', order_id)
      return new Response(
        JSON.stringify({ error: 'Transaction not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if already processed
    if (transaction.status !== 'pending') {
      console.log('Transaction already processed:', transaction.status)
      return new Response(
        JSON.stringify({ success: true, message: 'Already processed' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Process based on payment status
    // NOWPayments statuses: waiting, confirming, confirmed, sending, partially_paid, finished, failed, refunded, expired
    if (payment_status === 'finished' || payment_status === 'confirmed') {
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

      console.log(`Payment completed for order ${order_id}. Balance updated: ${currentBalance} -> ${newBalance}`)

      return new Response(
        JSON.stringify({ success: true, status: 'approved' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (payment_status === 'failed' || payment_status === 'expired' || payment_status === 'refunded') {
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

      console.log(`Payment failed for order ${order_id}: ${payment_status}`)

      return new Response(
        JSON.stringify({ success: true, status: 'rejected' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (payment_status === 'partially_paid') {
      // Partial payment - update note but keep pending
      await adminClient
        .from('transactions')
        .update({
          external_transaction_id: payment_id?.toString(),
          admin_note: `NOWPayments: Partially paid. Expected: $${price_amount}, Paid: ${actually_paid} ${pay_currency}`,
        })
        .eq('id', order_id)

      console.log(`Partial payment for order ${order_id}`)

      return new Response(
        JSON.stringify({ success: true, status: 'pending', message: 'Partially paid' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else {
      // Still processing (waiting, confirming, sending)
      await adminClient
        .from('transactions')
        .update({
          external_transaction_id: payment_id?.toString(),
          admin_note: `NOWPayments: ${payment_status}`,
        })
        .eq('id', order_id)

      console.log(`Payment status update for order ${order_id}: ${payment_status}`)

      return new Response(
        JSON.stringify({ success: true, status: 'pending', payment_status }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

  } catch (error) {
    console.error('IPN processing error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
