import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// BlinkPay public status endpoint (per official docs at blinkpay.cc/docs):
// GET /get-public-payment?payment_id={id}
// Returns: { payment: { id, status, amount, token, network, tx_hash, paid_at, ... } }
// Statuses: "pending" | "paid" | "expired"
// This is a PUBLIC endpoint — no API Secret required.

const BLINKPAY_BASE_URL = 'https://ljdsfsfwwqadyhdxfhvm.supabase.co/functions/v1'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Verify user auth
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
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

    const token = authHeader.replace('Bearer ', '')
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token)
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = claimsData.claims.sub as string
    const { transactionId } = await req.json()

    if (!transactionId) {
      return new Response(
        JSON.stringify({ error: 'Missing transactionId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get the transaction - must belong to this user
    const { data: transaction, error: txError } = await adminClient
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .eq('user_id', userId)
      .maybeSingle()

    if (txError || !transaction) {
      return new Response(
        JSON.stringify({ error: 'Transaction not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Already processed — return current status
    if (transaction.status === 'approved') {
      return new Response(
        JSON.stringify({ success: true, status: 'approved', credited: true, already_processed: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (transaction.status === 'rejected') {
      return new Response(
        JSON.stringify({ success: true, status: 'rejected', already_processed: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Still pending — try to verify via BlinkPay public API
    const paymentId = transaction.external_transaction_id
    if (paymentId) {
      try {
        console.log('Checking BlinkPay status for payment_id:', paymentId)

        const statusRes = await fetch(
          `${BLINKPAY_BASE_URL}/get-public-payment?payment_id=${paymentId}`,
          {
            headers: { 'apikey': Deno.env.get('SUPABASE_ANON_KEY')! },
          }
        )

        if (statusRes.ok) {
          const statusData = await statusRes.json()
          const blinkPayment = statusData.payment

          console.log('BlinkPay status response:', JSON.stringify(blinkPayment))

          if (blinkPayment?.status === 'paid') {
            // Payment confirmed on BlinkPay — credit the user
            // Atomic claim to prevent duplicate credits
            const { data: claimedTx, error: claimError } = await adminClient
              .from('transactions')
              .update({
                status: 'approved',
                processed_at: new Date().toISOString(),
                network: (blinkPayment.network || 'unknown').toUpperCase(),
                admin_note: `BlinkPay verified: ${blinkPayment.token || 'crypto'} on ${blinkPayment.network || 'unknown'}. TX: ${blinkPayment.tx_hash || 'N/A'}`,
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
              // Already claimed by webhook or another verify call
              return new Response(
                JSON.stringify({ success: true, status: 'approved', credited: true, already_processed: true }),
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
              // Rollback
              await adminClient
                .from('transactions')
                .update({ status: 'pending', processed_at: null, admin_note: `BlinkPay paid but credit failed: ${creditError.message}` })
                .eq('id', transaction.id)
                .eq('status', 'approved')

              return new Response(
                JSON.stringify({ error: 'Wallet credit failed' }),
                { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
              )
            }

            console.log(`Payment verified & credited: $${transaction.amount} to user ${transaction.user_id}`)

            // Process referral deposit commission
            try {
              await adminClient.rpc('process_deposit_commission', {
                p_user_id: transaction.user_id,
                p_deposit_amount: transaction.amount,
                p_transaction_id: transaction.id,
              })
            } catch (commErr) {
              console.error('Commission processing error:', commErr)
            }

            return new Response(
              JSON.stringify({ success: true, status: 'approved', credited: true }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            )
          }

          if (blinkPayment?.status === 'expired') {
            // Mark as rejected
            await adminClient
              .from('transactions')
              .update({
                status: 'rejected',
                processed_at: new Date().toISOString(),
                admin_note: 'BlinkPay: Payment expired',
              })
              .eq('id', transaction.id)
              .eq('status', 'pending')

            return new Response(
              JSON.stringify({ success: true, status: 'rejected', reason: 'expired' }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            )
          }

          // Still pending on BlinkPay side
          console.log('BlinkPay status is still:', blinkPayment?.status)
        } else {
          console.warn('BlinkPay status API returned:', statusRes.status)
        }
      } catch (apiErr) {
        console.error('BlinkPay API check error:', apiErr)
        // Fall through to return pending
      }
    }

    // Still pending
    return new Response(
      JSON.stringify({
        success: true,
        status: 'pending',
        message: 'Payment is still being processed. BlinkPay checks the blockchain every ~15 seconds.',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Verify payment error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
