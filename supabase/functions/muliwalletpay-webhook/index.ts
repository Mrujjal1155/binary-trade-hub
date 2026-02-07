import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Parse webhook payload
    const payload = await req.json()
    console.log('MuliWalletPay Webhook Payload:', JSON.stringify(payload))

    // Extract payment info
    const { event, payment, metadata } = payload

    if (!payment?.order_id) {
      console.error('No order_id in payload')
      return new Response(
        JSON.stringify({ error: 'Missing order_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const orderId = payment.order_id

    // Initialize admin client
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get transaction
    const { data: transaction, error: txError } = await adminClient
      .from('transactions')
      .select('*')
      .eq('id', orderId)
      .maybeSingle()

    if (txError || !transaction) {
      console.error('Transaction not found:', orderId)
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

    // Process based on event type
    if (event === 'payment.completed' || payment.status === 'paid') {
      // Payment successful
      await adminClient
        .from('transactions')
        .update({
          status: 'approved',
          external_transaction_id: payment.id?.toString(),
          processed_at: new Date().toISOString(),
          admin_note: `MuliWalletPay: ${payment.currency} on ${payment.network}. TX: ${payment.tx_hash || 'N/A'}`,
        })
        .eq('id', orderId)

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

      console.log(`Payment completed for order ${orderId}. Balance updated: ${currentBalance} -> ${newBalance}`)

      // Process deposit commission
      await adminClient.rpc('process_deposit_commission', {
        p_user_id: transaction.user_id,
        p_deposit_amount: transaction.amount,
        p_transaction_id: orderId,
      })

      return new Response(
        JSON.stringify({ success: true, status: 'approved' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else if (event === 'payment.failed' || event === 'payment.expired' || payment.status === 'failed' || payment.status === 'expired') {
      // Payment failed
      await adminClient
        .from('transactions')
        .update({
          status: 'rejected',
          external_transaction_id: payment.id?.toString(),
          processed_at: new Date().toISOString(),
          admin_note: `MuliWalletPay: Payment ${event || payment.status}`,
        })
        .eq('id', orderId)

      console.log(`Payment failed for order ${orderId}: ${event || payment.status}`)

      return new Response(
        JSON.stringify({ success: true, status: 'rejected' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else {
      // Still processing or unknown status
      await adminClient
        .from('transactions')
        .update({
          external_transaction_id: payment.id?.toString(),
          admin_note: `MuliWalletPay: ${event || payment.status}`,
        })
        .eq('id', orderId)

      console.log(`Payment status update for order ${orderId}: ${event || payment.status}`)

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
