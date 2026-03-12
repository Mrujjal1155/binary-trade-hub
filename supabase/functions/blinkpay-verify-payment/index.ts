import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// BlinkPay API base URL (from official docs)
const BLINKPAY_API_BASE = 'https://adwtrqqrlniidweympiz.supabase.co/functions/v1'

const normalizeStatus = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const normalized = value.trim().toLowerCase()
  return normalized.length ? normalized : null
}

// Check payment status via BlinkPay API
const checkBlinkPayStatus = async (
  paymentId: string,
  apiKey: string,
  secretKey: string
): Promise<{ status: string; txHash: string | null } | null> => {
  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'x-api-secret': secretKey,
  }

  // Try gateway-verify-payment endpoint (confirmed to exist - not 404)
  const endpoints = [
    { url: `${BLINKPAY_API_BASE}/gateway-verify-payment`, method: 'POST', body: { payment_id: paymentId } },
    { url: `${BLINKPAY_API_BASE}/gateway-verify-payment`, method: 'POST', body: { id: paymentId } },
    { url: `${BLINKPAY_API_BASE}/gateway-create-payment`, method: 'POST', body: { payment_id: paymentId, action: 'status' } },
  ]

  for (const endpoint of endpoints) {
    try {
      console.log(`Trying BlinkPay API: ${endpoint.method} ${endpoint.url}`)

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000) // 10s timeout

      const response = await fetch(endpoint.url, {
        method: endpoint.method,
        headers,
        body: JSON.stringify(endpoint.body),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        console.log(`BlinkPay API ${endpoint.url} returned ${response.status}`)
        continue
      }

      const data = await response.json()
      console.log(`BlinkPay API response:`, JSON.stringify(data))

      // Extract status from various response formats
      const status = normalizeStatus(
        data.status || data.payment_status || data.payment?.status
      )
      const txHash = data.tx_hash || data.payment?.tx_hash || data.transaction_hash || null

      if (status) {
        return { status, txHash: typeof txHash === 'string' ? txHash : null }
      }

      // If we got a response but no status, check for success indicators
      if (data.success === true || data.paid === true) {
        return { status: 'paid', txHash: typeof txHash === 'string' ? txHash : null }
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.log(`BlinkPay API ${endpoint.url} timed out`)
      } else {
        console.log(`BlinkPay API error:`, error instanceof Error ? error.message : String(error))
      }
      continue
    }
  }

  // Also try querying BlinkPay's Supabase REST API directly for the payment record
  try {
    console.log('Trying BlinkPay REST API for payment record')
    const restUrl = `https://adwtrqqrlniidweympiz.supabase.co/rest/v1/payments?id=eq.${encodeURIComponent(paymentId)}&select=status,tx_hash,paid_at`
    
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)
    
    const response = await fetch(restUrl, {
      method: 'GET',
      headers: {
        'apikey': apiKey.startsWith('pk_') ? apiKey : '',
        'Authorization': `Bearer ${apiKey}`,
      },
      signal: controller.signal,
    })
    
    clearTimeout(timeoutId)
    
    if (response.ok) {
      const data = await response.json()
      console.log('BlinkPay REST API response:', JSON.stringify(data))
      
      if (Array.isArray(data) && data.length > 0) {
        const payment = data[0]
        const status = normalizeStatus(payment.status)
        if (status) {
          return { status, txHash: payment.tx_hash || null }
        }
      }
    } else {
      console.log(`BlinkPay REST API returned ${response.status}`)
    }
  } catch (error) {
    console.log('BlinkPay REST API error:', error instanceof Error ? error.message : String(error))
  }

  return null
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

    console.log('Checking payment status for:', paymentId, 'order:', transactionId)

    // Get API credentials from gateway settings
    const { data: settings } = await adminClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'muliwalletpay_gateway')
      .maybeSingle()

    const gatewaySettings = settings?.value as {
      api_key?: string
      secret_key?: string
    } | null

    const apiKey = gatewaySettings?.api_key || Deno.env.get('MULIWALLETPAY_API_KEY') || ''
    const secretKey = gatewaySettings?.secret_key || Deno.env.get('MULIWALLETPAY_SECRET_KEY') || ''

    let paymentStatus: string | null = null
    let txHash: string | null = null

    // Check via BlinkPay API
    if (apiKey && secretKey) {
      const apiResult = await checkBlinkPayStatus(paymentId, apiKey, secretKey)
      if (apiResult) {
        paymentStatus = apiResult.status
        txHash = apiResult.txHash
        console.log('BlinkPay API detected status:', paymentStatus, 'txHash:', txHash)
      }
    }

    if (!paymentStatus) {
      return new Response(
        JSON.stringify({
          success: false,
          status: 'pending',
          message: 'Could not verify payment status. Payment may still be processing. The webhook will auto-credit when confirmed.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Final payment status:', paymentStatus)

    // Process based on status
    const isPaid = ['paid', 'completed', 'confirmed', 'success'].includes(paymentStatus)
    const isFailed = ['failed', 'expired', 'cancelled', 'rejected'].includes(paymentStatus)

    if (isPaid) {
      // Claim processing to avoid duplicate credits
      const { data: claimedTx, error: claimError } = await adminClient
        .from('transactions')
        .update({
          status: 'approved',
          processed_at: new Date().toISOString(),
          admin_note: `BlinkPay verified: ${paymentStatus}. TX: ${txHash || 'N/A'}`,
        })
        .eq('id', transactionId)
        .eq('status', 'pending')
        .select('id')
        .maybeSingle()

      if (claimError) throw claimError

      if (!claimedTx) {
        return new Response(
          JSON.stringify({ success: true, status: 'approved', already_processed: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Credit balance atomically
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
          JSON.stringify({ error: 'Payment detected but wallet credit failed. Please retry.' }),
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
      await adminClient
        .from('transactions')
        .update({
          status: 'rejected',
          processed_at: new Date().toISOString(),
          admin_note: `BlinkPay: ${paymentStatus}`,
        })
        .eq('id', transactionId)
        .eq('status', 'pending')

      return new Response(
        JSON.stringify({ success: true, status: 'rejected' }),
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
