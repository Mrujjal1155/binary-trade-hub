import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// BlinkPay base URLs
const BLINKPAY_API_BASE = 'https://adwtrqqrlniidweympiz.supabase.co/functions/v1'
const BLINKPAY_PUBLIC_PAYMENT_URL = 'https://blinkpay.cc/pay'

const normalizeStatus = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const normalized = value.trim().toLowerCase()
  return normalized.length ? normalized : null
}

const extractTxHashFromHtml = (html: string): string | null => {
  // Match explorer tx links like /tx/0x... or /tx/abc123
  const txHashFromLink = html.match(/\/tx\/([A-Za-z0-9]{16,})/i)
  if (txHashFromLink?.[1]) return txHashFromLink[1]
  // Match raw hex hashes
  const rawHash = html.match(/0x[a-fA-F0-9]{16,}/)
  return rawHash?.[0] ?? null
}

// Method 1: Check via BlinkPay API using API keys from gateway settings
const checkBlinkPayAPI = async (
  paymentId: string,
  apiKey: string,
  secretKey: string
): Promise<{ status: string; txHash: string | null } | null> => {
  try {
    // Try the gateway-check-payment endpoint (common pattern for payment gateways)
    const checkEndpoints = [
      `${BLINKPAY_API_BASE}/gateway-check-payment`,
      `${BLINKPAY_API_BASE}/gateway-payment-status`,
    ]

    for (const endpoint of checkEndpoints) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'x-api-secret': secretKey,
          },
          body: JSON.stringify({ payment_id: paymentId }),
        })

        if (response.ok) {
          const data = await response.json()
          console.log(`BlinkPay API response from ${endpoint}:`, JSON.stringify(data))

          if (data.status || data.payment?.status) {
            const status = normalizeStatus(data.status || data.payment?.status)
            const txHash = data.tx_hash || data.payment?.tx_hash || null
            if (status) {
              return { status, txHash }
            }
          }
        }
      } catch {
        // Try next endpoint
        continue
      }
    }

    // Try GET with payment_id as query param
    try {
      const response = await fetch(
        `${BLINKPAY_API_BASE}/gateway-payment-status?payment_id=${encodeURIComponent(paymentId)}`,
        {
          method: 'GET',
          headers: {
            'x-api-key': apiKey,
            'x-api-secret': secretKey,
          },
        }
      )
      if (response.ok) {
        const data = await response.json()
        console.log('BlinkPay API GET response:', JSON.stringify(data))
        const status = normalizeStatus(data.status || data.payment?.status)
        if (status) {
          return { status, txHash: data.tx_hash || data.payment?.tx_hash || null }
        }
      }
    } catch {
      // Ignore
    }

    return null
  } catch (error) {
    console.log('BlinkPay API check error:', error instanceof Error ? error.message : String(error))
    return null
  }
}

// Method 2: Check via public payment page scraping (fallback)
const checkBlinkPayPublicPage = async (
  paymentId: string,
  orderId: string
): Promise<{ status: string; txHash: string | null } | null> => {
  try {
    const response = await fetch(`${BLINKPAY_PUBLIC_PAYMENT_URL}/${encodeURIComponent(paymentId)}`)
    if (!response.ok) return null

    const html = await response.text()
    const normalizedHtml = html.toLowerCase()

    // Log a snippet for debugging
    console.log('BlinkPay page length:', html.length, 'chars')

    // Check for paid indicators - comprehensive patterns
    const paidPatterns = [
      'payment successful',
      'payment has been confirmed',
      'your payment has been confirmed',
      'payment completed',
      'payment complete',
      'successfully paid',
      'transaction confirmed',
      'transaction successful',
      '"status":"paid"',
      '"status": "paid"',
      "'status':'paid'",
      'status":"completed"',
      'status": "completed"',
      'paid at',
      'paid_at',
      'confirmed at',
      'payment received',
      'deposit confirmed',
      'bg-green', // Green status indicator
      'text-green', // Green text
      'payment_status.*paid',
      'payment_status.*completed',
      'payment_status.*confirmed',
    ]

    const isPaid = paidPatterns.some((text) => normalizedHtml.includes(text))

    if (isPaid) {
      return {
        status: 'paid',
        txHash: extractTxHashFromHtml(html),
      }
    }

    // Check for failed indicators
    const failedPatterns = [
      'payment failed',
      'payment expired',
      'payment cancelled',
      'payment canceled',
      'transaction failed',
      'transaction expired',
      '"status":"failed"',
      '"status":"expired"',
      '"status":"cancelled"',
      '"status": "failed"',
      '"status": "expired"',
      'payment has expired',
      'this payment has expired',
      'link has expired',
    ]

    const isFailed = failedPatterns.some((text) => normalizedHtml.includes(text))

    if (isFailed) {
      return {
        status: 'failed',
        txHash: extractTxHashFromHtml(html),
      }
    }

    // Try to extract JSON data embedded in the page
    const jsonMatch = html.match(/window\.__INITIAL_DATA__\s*=\s*({.*?})\s*;/s)
      || html.match(/data-payment='({.*?})'/s)
      || html.match(/data-status="([^"]+)"/)

    if (jsonMatch) {
      const matchStr = jsonMatch[1] || jsonMatch[0]
      const lowerMatch = matchStr.toLowerCase()
      if (lowerMatch.includes('"paid"') || lowerMatch.includes('"completed"') || lowerMatch.includes('"confirmed"')) {
        return { status: 'paid', txHash: extractTxHashFromHtml(html) }
      }
      if (lowerMatch.includes('"failed"') || lowerMatch.includes('"expired"') || lowerMatch.includes('"cancelled"')) {
        return { status: 'failed', txHash: extractTxHashFromHtml(html) }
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

    console.log('Checking payment status for:', paymentId, 'order:', transactionId)

    let paymentStatus: string | null = null
    let txHash: string | null = null

    // Method 1: Try BlinkPay API with gateway credentials
    const { data: settings } = await adminClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'muliwalletpay_gateway')
      .maybeSingle()

    const gatewaySettings = settings?.value as {
      api_key?: string
      secret_key?: string
    } | null

    const apiKey = gatewaySettings?.api_key || Deno.env.get('MULIWALLETPAY_API_KEY')
    const secretKey = gatewaySettings?.secret_key || Deno.env.get('MULIWALLETPAY_SECRET_KEY')

    if (apiKey && secretKey) {
      const apiResult = await checkBlinkPayAPI(paymentId, apiKey, secretKey)
      if (apiResult) {
        paymentStatus = apiResult.status
        txHash = apiResult.txHash
        console.log('BlinkPay API status:', paymentStatus)
      }
    }

    // Method 2: Fallback to public page scraping
    if (!paymentStatus || paymentStatus === 'pending') {
      const publicResult = await checkBlinkPayPublicPage(paymentId, transactionId)
      if (publicResult && publicResult.status !== 'pending') {
        paymentStatus = publicResult.status
        txHash = publicResult.txHash || txHash
        console.log('BlinkPay public page status:', paymentStatus)
      } else if (!paymentStatus && publicResult) {
        paymentStatus = publicResult.status
        txHash = publicResult.txHash || txHash
      }
    }

    if (!paymentStatus) {
      return new Response(
        JSON.stringify({
          success: false,
          status: 'pending',
          message: 'Could not verify payment status. Payment may still be processing.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Final payment status:', paymentStatus, 'txHash:', txHash)

    // Process based on status
    const isPaid = ['paid', 'completed', 'confirmed', 'success'].includes(paymentStatus)
    const isFailed = ['failed', 'expired', 'cancelled', 'rejected'].includes(paymentStatus)

    if (isPaid) {
      const processedAt = new Date().toISOString()

      // Claim processing first to avoid duplicate credits
      const { data: claimedTx, error: claimError } = await adminClient
        .from('transactions')
        .update({
          status: 'approved',
          processed_at: processedAt,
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
        // Rollback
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
