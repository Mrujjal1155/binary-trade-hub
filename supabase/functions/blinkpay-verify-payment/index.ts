import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

const BLINKPAY_BASE_URL = 'https://adwtrqqrlniidweympiz.supabase.co/functions/v1'
const BLINKPAY_PUBLIC_PAYMENT_URL = 'https://blinkpay.cc/pay'

const normalizeStatus = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const normalized = value.trim().toLowerCase()
  return normalized.length ? normalized : null
}

const extractTxHashFromHtml = (html: string): string | null => {
  const txHashFromLink = html.match(/\/tx\/([A-Za-z0-9]{16,})/i)
  if (txHashFromLink?.[1]) return txHashFromLink[1]

  const rawHash = html.match(/0x[a-fA-F0-9]{16,}/)
  return rawHash?.[0] ?? null
}

const extractOrderIdFromHtml = (html: string): string | null => {
  const orderIdMatch = html.match(/Order\s*ID[\s\S]{0,200}?([0-9a-fA-F-]{36})/i)
  return orderIdMatch?.[1] ?? null
}

const checkBlinkPayPublicStatus = async (paymentId: string, orderId: string) => {
  try {
    const response = await fetch(`${BLINKPAY_PUBLIC_PAYMENT_URL}/${encodeURIComponent(paymentId)}`)
    if (!response.ok) return null

    const html = await response.text()
    const normalizedHtml = html.toLowerCase()

    const detectedOrderId = extractOrderIdFromHtml(html)
    if (detectedOrderId && detectedOrderId.toLowerCase() !== orderId.toLowerCase()) {
      console.log('BlinkPay public page order ID mismatch', { expected: orderId, found: detectedOrderId })
      return null
    }

    const isPaid = [
      'payment successful',
      'payment has been confirmed',
      'your payment has been confirmed',
      'payment completed',
      'status":"paid',
      'paid at',
    ].some((text) => normalizedHtml.includes(text))

    if (isPaid) {
      return {
        status: 'paid',
        txHash: extractTxHashFromHtml(html),
      }
    }

    const isFailed = [
      'payment failed',
      'payment expired',
      'payment cancelled',
      'payment canceled',
      'status":"failed',
      'status":"expired',
      'status":"cancelled',
    ].some((text) => normalizedHtml.includes(text))

    if (isFailed) {
      return {
        status: 'failed',
        txHash: extractTxHashFromHtml(html),
      }
    }

    return {
      status: 'pending',
      txHash: extractTxHashFromHtml(html),
    }
  } catch (error) {
    console.log('BlinkPay public page check error:', error instanceof Error ? error.message : String(error))
    return null
  }
}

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

    // Already processed
    if (transaction.status !== 'pending') {
      return new Response(
        JSON.stringify({ success: true, status: transaction.status, already_processed: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const paymentId = transaction.external_transaction_id
    if (!paymentId) {
      return new Response(
        JSON.stringify({ error: 'No payment ID found' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get API credentials
    const { data: settings } = await adminClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'muliwalletpay_gateway')
      .maybeSingle()

    const gatewaySettings = settings?.value as { api_key?: string; secret_key?: string } | null
    const apiKey = gatewaySettings?.api_key || Deno.env.get('MULIWALLETPAY_API_KEY')
    const secretKey = gatewaySettings?.secret_key || Deno.env.get('MULIWALLETPAY_SECRET_KEY')

    if (!apiKey || !secretKey) {
      return new Response(
        JSON.stringify({ error: 'Gateway not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify payment using BlinkPay hosted payment page status
    console.log('Checking payment status for:', paymentId)

    const publicStatus = await checkBlinkPayPublicStatus(paymentId, transaction.id)

    let paymentStatus: string | null = null
    let paymentData: Record<string, unknown> | null = null

    if (publicStatus) {
      paymentStatus = normalizeStatus(publicStatus.status)
      paymentData = {
        tx_hash: publicStatus.txHash,
      }
      console.log('BlinkPay public page status:', paymentStatus)
    }


    if (!paymentStatus) {
      return new Response(
        JSON.stringify({
          success: false,
          status: 'pending',
          message: 'Could not verify payment status from gateway. Payment may still be processing.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Payment status from BlinkPay:', paymentStatus)

    // Process based on status
    const isPaid = ['paid', 'completed', 'confirmed', 'success'].includes(paymentStatus.toLowerCase())
    const isFailed = ['failed', 'expired', 'cancelled', 'rejected'].includes(paymentStatus.toLowerCase())

    if (isPaid) {
      const txHash = paymentData?.tx_hash || paymentData?.payment?.tx_hash || 'N/A'
      const processedAt = new Date().toISOString()

      // Claim processing first to avoid duplicate credits in concurrent requests
      const { data: claimedTx, error: claimError } = await adminClient
        .from('transactions')
        .update({
          status: 'approved',
          processed_at: processedAt,
          admin_note: `BlinkPay verified: ${paymentStatus}. TX: ${txHash}`,
        })
        .eq('id', transactionId)
        .eq('status', 'pending')
        .select('id')
        .maybeSingle()

      if (claimError) {
        throw claimError
      }

      if (!claimedTx) {
        return new Response(
          JSON.stringify({ success: true, status: 'approved', already_processed: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const { error: creditError } = await adminClient.rpc('increment_wallet_balance', {
        p_user_id: userId,
        p_column: 'real_balance',
        p_amount: transaction.amount,
      })

      if (creditError) {
        console.error('Wallet credit error:', creditError)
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
          JSON.stringify({ error: 'Payment detected but wallet credit failed. Please retry verification.' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Process referral commission
      try {
        await adminClient.rpc('process_deposit_commission', {
          p_user_id: userId,
          p_deposit_amount: transaction.amount,
          p_transaction_id: transactionId,
        })
      } catch (e) {
        console.error('Commission error:', e)
      }

      console.log(`Payment verified and credited: $${transaction.amount} to user ${userId}`)

      return new Response(
        JSON.stringify({ success: true, status: 'approved', credited: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    } else if (isFailed) {
      const { data: rejectedTx, error: rejectError } = await adminClient
        .from('transactions')
        .update({
          status: 'rejected',
          processed_at: new Date().toISOString(),
          admin_note: `BlinkPay: ${paymentStatus}`,
        })
        .eq('id', transactionId)
        .eq('status', 'pending')
        .select('id')
        .maybeSingle()

      if (rejectError) {
        throw rejectError
      }

      return new Response(
        JSON.stringify({ success: true, status: 'rejected', already_processed: !rejectedTx }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    } else {
      return new Response(
        JSON.stringify({ success: true, status: 'pending', gateway_status: paymentStatus }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

  } catch (error) {
    console.error('Verify payment error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
