import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// BlinkPay sends two possible webhook formats:
//
// Format 1 (FLAT - actual production format):
// {
//   "event": "payment.completed",
//   "payment_id": "uuid-here",
//   "amount": 5,
//   "token": "USDT",
//   "network": "bsc",
//   "tx_hash": "0x...",
//   "paid_at": "2026-03-12T00:48:04.922Z"
// }
//
// Format 2 (NESTED - per docs):
// {
//   "event": "payment.completed",
//   "payment": { "id": "...", "order_id": "...", "tx_hash": "...", ... },
//   "metadata": { "user_id": "...", "transaction_id": "..." }
// }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const rawBody = await req.text()
    const payload = JSON.parse(rawBody)
    
    console.log('BlinkPay Webhook received:', JSON.stringify(payload))

    const event = payload.event

    // Extract payment data from BOTH flat and nested formats
    const payment = payload.payment || {}
    const metadata = payload.metadata || {}

    // Payment ID: flat `payment_id` or nested `payment.id`
    const paymentId = payload.payment_id || payment.id

    // Transaction hash
    const txHash = payload.tx_hash || payment.tx_hash

    // Token/network info
    const tokenSymbol = payload.token || payment.currency || payment.token
    const networkName = payload.network || payment.network

    // Order ID (our transaction ID): only available in nested format
    const orderId = payment.order_id || metadata.transaction_id

    // Initialize admin client
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Find the transaction:
    // 1. Try order_id if available (direct match to our transaction.id)
    // 2. Otherwise, look up by external_transaction_id = payment_id
    let transaction = null

    if (orderId) {
      const { data, error } = await adminClient
        .from('transactions')
        .select('*')
        .eq('id', orderId)
        .maybeSingle()
      
      if (!error && data) transaction = data
    }

    if (!transaction && paymentId) {
      const { data, error } = await adminClient
        .from('transactions')
        .select('*')
        .eq('external_transaction_id', paymentId)
        .maybeSingle()
      
      if (!error && data) transaction = data
    }

    if (!transaction) {
      console.error('Transaction not found. paymentId:', paymentId, 'orderId:', orderId)
      return new Response(
        JSON.stringify({ error: 'Transaction not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Found transaction:', transaction.id, 'status:', transaction.status)

    // Idempotency: skip if already processed
    if (transaction.status !== 'pending') {
      console.log('Transaction already processed:', transaction.status)
      return new Response(
        JSON.stringify({ success: true, message: 'Already processed' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Process based on event type
    if (event === 'payment.completed') {
      // Claim processing with atomic update to prevent duplicate credits
      const { data: claimedTx, error: claimError } = await adminClient
        .from('transactions')
        .update({
          status: 'approved',
          external_transaction_id: paymentId?.toString() || transaction.external_transaction_id,
          processed_at: new Date().toISOString(),
          admin_note: `BlinkPay webhook: ${tokenSymbol || 'crypto'} on ${networkName || 'unknown'}. TX: ${txHash || 'N/A'}`,
        })
        .eq('id', transaction.id)
        .eq('status', 'pending')
        .select('id')
        .maybeSingle()

      if (claimError) {
        console.error('Claim error:', claimError)
        throw claimError
      }

      if (!claimedTx) {
        console.log('Transaction already claimed by another process')
        return new Response(
          JSON.stringify({ success: true, message: 'Already processed' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Credit user's real balance atomically
      const { error: creditError } = await adminClient.rpc('increment_wallet_balance', {
        p_user_id: transaction.user_id,
        p_column: 'real_balance',
        p_amount: transaction.amount,
      })

      if (creditError) {
        console.error('Wallet credit error:', creditError)
        // Rollback transaction status
        await adminClient
          .from('transactions')
          .update({
            status: 'pending',
            processed_at: null,
            admin_note: `BlinkPay paid but wallet credit failed: ${creditError.message}`,
          })
          .eq('id', transaction.id)
          .eq('status', 'approved')

        return new Response(
          JSON.stringify({ error: 'Wallet credit failed' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      console.log(`Payment completed: $${transaction.amount} credited to user ${transaction.user_id}`)

      // Process referral deposit commission
      try {
        await adminClient.rpc('process_deposit_commission', {
          p_user_id: transaction.user_id,
          p_deposit_amount: transaction.amount,
          p_transaction_id: transaction.id,
        })
        console.log('Deposit commission processed')
      } catch (commErr) {
        console.error('Commission processing error:', commErr)
      }

      return new Response(
        JSON.stringify({ success: true, status: 'approved' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (event === 'payment.failed' || event === 'payment.expired') {
      await adminClient
        .from('transactions')
        .update({
          status: 'rejected',
          external_transaction_id: paymentId?.toString() || transaction.external_transaction_id,
          processed_at: new Date().toISOString(),
          admin_note: `BlinkPay: Payment ${event}`,
        })
        .eq('id', transaction.id)
        .eq('status', 'pending')

      console.log(`Payment ${event} for transaction ${transaction.id}`)

      return new Response(
        JSON.stringify({ success: true, status: 'rejected' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else {
      await adminClient
        .from('transactions')
        .update({
          external_transaction_id: paymentId?.toString() || transaction.external_transaction_id,
          admin_note: `BlinkPay: ${event || 'unknown event'}`,
        })
        .eq('id', transaction.id)

      console.log(`Payment event '${event}' for transaction ${transaction.id}`)

      return new Response(
        JSON.stringify({ success: true, status: 'pending', event }),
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
