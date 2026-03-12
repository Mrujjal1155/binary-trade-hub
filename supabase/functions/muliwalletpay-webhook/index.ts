import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// BlinkPay Webhook Payload format (from official docs):
// {
//   "event": "payment.completed",
//   "payment": {
//     "id": "pay_a1b2c3d4e5f6",
//     "amount": 100.00,
//     "currency": "USDT",
//     "network": "tron",
//     "status": "paid",
//     "order_id": "ORDER_12345",
//     "tx_hash": "abc123...xyz789",
//     "paid_at": "2024-01-15T12:15:00Z"
//   },
//   "metadata": {
//     "user_id": "usr_123",
//     "transaction_id": "..."
//   }
// }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const rawBody = await req.text()
    const payload = JSON.parse(rawBody)
    
    console.log('BlinkPay Webhook received:', JSON.stringify(payload))

    // Extract data from official nested format
    const event = payload.event
    const payment = payload.payment || {}
    const metadata = payload.metadata || {}

    // Get order_id (our transaction ID)
    const transactionId = payment.order_id || metadata.transaction_id
    const paymentId = payment.id
    const txHash = payment.tx_hash
    const tokenSymbol = payment.currency || payment.token
    const networkName = payment.network

    if (!transactionId) {
      console.error('No order_id in webhook payload:', JSON.stringify(payload))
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
        .eq('id', transactionId)
        .eq('status', 'pending') // Only update if still pending (atomic claim)
        .select('id')
        .maybeSingle()

      if (claimError) {
        console.error('Claim error:', claimError)
        throw claimError
      }

      if (!claimedTx) {
        // Another process already claimed this transaction
        console.log('Transaction already claimed by another process')
        return new Response(
          JSON.stringify({ success: true, message: 'Already processed' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Credit user's real balance atomically using RPC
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
          .eq('id', transactionId)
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

    } else if (event === 'payment.failed' || event === 'payment.expired') {
      // Payment failed or expired - atomic claim
      await adminClient
        .from('transactions')
        .update({
          status: 'rejected',
          external_transaction_id: paymentId?.toString() || transaction.external_transaction_id,
          processed_at: new Date().toISOString(),
          admin_note: `BlinkPay: Payment ${event}`,
        })
        .eq('id', transactionId)
        .eq('status', 'pending')

      console.log(`Payment ${event} for order ${transactionId}`)

      return new Response(
        JSON.stringify({ success: true, status: 'rejected' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else {
      // Unknown or pending event - just log and update note
      await adminClient
        .from('transactions')
        .update({
          external_transaction_id: paymentId?.toString() || transaction.external_transaction_id,
          admin_note: `BlinkPay: ${event || 'unknown event'}`,
        })
        .eq('id', transactionId)

      console.log(`Payment event '${event}' for order ${transactionId}`)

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
