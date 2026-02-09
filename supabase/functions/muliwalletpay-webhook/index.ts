import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createHmac, timingSafeEqual } from "node:crypto";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, x-signature, x-webhook-signature',
}

// Verify webhook signature using HMAC-SHA256
async function verifyWebhookSignature(
  body: string,
  signature: string | null,
  secret: string
): Promise<boolean> {
  if (!signature) {
    console.error('Missing webhook signature header')
    return false
  }

  try {
    // Compute expected signature
    const expectedSignature = createHmac('sha256', secret)
      .update(body)
      .digest('hex')

    // Use constant-time comparison to prevent timing attacks
    const expectedBuffer = Buffer.from(expectedSignature, 'hex')
    const signatureBuffer = Buffer.from(signature.replace('sha256=', ''), 'hex')

    if (expectedBuffer.length !== signatureBuffer.length) {
      console.error('Signature length mismatch')
      return false
    }

    return timingSafeEqual(expectedBuffer, signatureBuffer)
  } catch (err) {
    console.error('Signature verification error:', err)
    return false
  }
}

// MuliWalletPay Webhook Payload format:
// {
//   "event": "payment.completed",
//   "payment_id": "pay_abc123",
//   "order_id": "ORDER-123",
//   "amount": 100,
//   "token": "USDT",
//   "tx_hash": "abc123...",
//   "paid_at": "2024-01-01T12:25:00Z"
// }

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Get raw body for signature verification
    const rawBody = await req.text()
    
    // Get webhook secret from environment
    const webhookSecret = Deno.env.get('MULIWALLETPAY_WEBHOOK_SECRET')
    
    if (!webhookSecret) {
      console.error('MULIWALLETPAY_WEBHOOK_SECRET not configured - rejecting webhook')
      return new Response(
        JSON.stringify({ error: 'Webhook secret not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get signature from header (check multiple possible header names)
    const signature = req.headers.get('x-signature') || 
                      req.headers.get('x-webhook-signature') ||
                      req.headers.get('x-hub-signature-256')

    // Verify signature
    const isValid = await verifyWebhookSignature(rawBody, signature, webhookSecret)
    
    if (!isValid) {
      console.error('Invalid webhook signature - possible forgery attempt')
      return new Response(
        JSON.stringify({ error: 'Invalid signature' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Webhook signature verified successfully')

    // Parse webhook payload
    const payload = JSON.parse(rawBody)
    console.log('MuliWalletPay Webhook Payload:', JSON.stringify(payload))

    // Extract payment info - MuliWalletPay sends flat payload
    const { 
      event, 
      payment_id, 
      order_id, 
      amount, 
      token, 
      network,
      tx_hash, 
      paid_at,
      // Also support nested payment object format for backwards compatibility
      payment,
      metadata 
    } = payload

    // Get order_id from either flat or nested format
    const transactionId = order_id || payment?.order_id
    const paymentId = payment_id || payment?.id
    const txHash = tx_hash || payment?.tx_hash
    const tokenSymbol = token || payment?.currency || payment?.token
    const networkName = network || payment?.network

    if (!transactionId) {
      console.error('No order_id in payload:', JSON.stringify(payload))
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
      .eq('id', transactionId)
      .maybeSingle()

    if (txError || !transaction) {
      console.error('Transaction not found:', transactionId)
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

    // Determine event type
    const eventType = event || payment?.status

    // Process based on event type
    if (eventType === 'payment.completed' || eventType === 'paid' || eventType === 'confirmed') {
      // Payment successful
      await adminClient
        .from('transactions')
        .update({
          status: 'approved',
          external_transaction_id: paymentId?.toString(),
          processed_at: new Date().toISOString(),
          admin_note: `MuliWalletPay: ${tokenSymbol} on ${networkName}. TX: ${txHash || 'N/A'}`,
        })
        .eq('id', transactionId)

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
        .update({ real_balance: newBalance, updated_at: new Date().toISOString() })
        .eq('user_id', transaction.user_id)

      console.log(`Payment completed for order ${transactionId}. Balance updated: ${currentBalance} -> ${newBalance}`)

      // Process deposit commission
      try {
        await adminClient.rpc('process_deposit_commission', {
          p_user_id: transaction.user_id,
          p_deposit_amount: transaction.amount,
          p_transaction_id: transactionId,
        })
        console.log('Deposit commission processed')
      } catch (commErr) {
        console.error('Commission processing error:', commErr)
      }

      return new Response(
        JSON.stringify({ success: true, status: 'approved' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (eventType === 'payment.failed' || eventType === 'payment.expired' || eventType === 'failed' || eventType === 'expired') {
      // Payment failed
      await adminClient
        .from('transactions')
        .update({
          status: 'rejected',
          external_transaction_id: paymentId?.toString(),
          processed_at: new Date().toISOString(),
          admin_note: `MuliWalletPay: Payment ${eventType}`,
        })
        .eq('id', transactionId)

      console.log(`Payment failed for order ${transactionId}: ${eventType}`)

      return new Response(
        JSON.stringify({ success: true, status: 'rejected' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else {
      // Still processing or unknown status
      await adminClient
        .from('transactions')
        .update({
          external_transaction_id: paymentId?.toString(),
          admin_note: `MuliWalletPay: ${eventType || 'pending'}`,
        })
        .eq('id', transactionId)

      console.log(`Payment status update for order ${transactionId}: ${eventType}`)

      return new Response(
        JSON.stringify({ success: true, status: 'pending', event: eventType }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

  } catch (error) {
    console.error('Webhook processing error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})