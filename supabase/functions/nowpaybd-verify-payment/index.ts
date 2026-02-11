import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.93.1'
import { createHmac, timingSafeEqual } from "node:crypto";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-signature, x-webhook-signature',
}

interface VerifyRequest {
  transactionId: string;
  nowpaybdTransactionId: string;
}

interface WebhookPayload {
  transaction_id: string;
  status: string;
  amount: number;
  payment_method?: string;
  order_id?: string;
  [key: string]: unknown;
}

// Verify webhook signature using HMAC-SHA256
function verifyWebhookSignature(
  body: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature) {
    return false
  }

  try {
    const expectedSignature = createHmac('sha256', secret)
      .update(body)
      .digest('hex')

    const expectedBuffer = Buffer.from(expectedSignature, 'hex')
    const signatureBuffer = Buffer.from(signature.replace('sha256=', ''), 'hex')

    if (expectedBuffer.length !== signatureBuffer.length) {
      return false
    }

    return timingSafeEqual(expectedBuffer, signatureBuffer)
  } catch {
    return false
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const rawBody = await req.text()
    
    // Initialize admin client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get NowPayBD credentials
    const apiKey = Deno.env.get('NOWPAYBD_API_KEY')
    const secretKey = Deno.env.get('NOWPAYBD_SECRET_KEY')
    const brandKey = Deno.env.get('NOWPAYBD_BRAND_KEY')
    const webhookSecret = Deno.env.get('NOWPAYBD_WEBHOOK_SECRET') || secretKey

    if (!apiKey || !secretKey || !brandKey) {
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if this is a webhook callback from NowPayBD
    const signature = req.headers.get('x-signature') || 
                      req.headers.get('x-webhook-signature') ||
                      req.headers.get('x-nowpaybd-signature')
    
    const isWebhookRequest = signature !== null

    if (isWebhookRequest) {
      // This is a webhook callback - verify signature
      if (!webhookSecret) {
        console.error('Webhook secret not configured')
        return new Response(
          JSON.stringify({ error: 'Webhook secret not configured' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const isValidSignature = verifyWebhookSignature(rawBody, signature, webhookSecret)
      
      if (!isValidSignature) {
        console.error('Invalid webhook signature - rejecting request')
        return new Response(
          JSON.stringify({ error: 'Invalid signature' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      console.log('NowPayBD webhook signature verified')
      
      // Process webhook payload
      const webhookPayload: WebhookPayload = JSON.parse(rawBody)
      console.log('NowPayBD Webhook:', JSON.stringify(webhookPayload))

      const transactionId = webhookPayload.order_id
      const externalTxId = webhookPayload.transaction_id
      const status = webhookPayload.status

      if (!transactionId) {
        return new Response(
          JSON.stringify({ error: 'Missing order_id' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get transaction
      const { data: transaction, error: txError } = await supabaseAdmin
        .from('transactions')
        .select('*')
        .eq('id', transactionId)
        .maybeSingle()

      if (txError || !transaction) {
        return new Response(
          JSON.stringify({ error: 'Transaction not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (transaction.status !== 'pending') {
        return new Response(
          JSON.stringify({ success: true, message: 'Already processed' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (status === 'COMPLETED') {
        // Credit balance
        await supabaseAdmin
          .from('transactions')
          .update({
            status: 'approved',
            external_transaction_id: externalTxId,
            processed_at: new Date().toISOString(),
            admin_note: `NowPayBD verified via webhook. Method: ${webhookPayload.payment_method || 'N/A'}`,
          })
          .eq('id', transactionId)

        const { data: wallet } = await supabaseAdmin
          .from('wallets')
          .select('real_balance')
          .eq('user_id', transaction.user_id)
          .single()

        const newBalance = (wallet?.real_balance || 0) + transaction.amount

        await supabaseAdmin
          .from('wallets')
          .update({ real_balance: newBalance, updated_at: new Date().toISOString() })
          .eq('user_id', transaction.user_id)

        // Process commission
        try {
          await supabaseAdmin.rpc('process_deposit_commission', {
            p_user_id: transaction.user_id,
            p_deposit_amount: transaction.amount,
            p_transaction_id: transactionId,
          })
        } catch (err) {
          console.error('Commission error:', err)
        }

        return new Response(
          JSON.stringify({ success: true, status: 'approved' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )

      } else if (status === 'FAILED' || status === 'CANCELLED' || status === 'EXPIRED') {
        await supabaseAdmin
          .from('transactions')
          .update({
            status: 'rejected',
            external_transaction_id: externalTxId,
            processed_at: new Date().toISOString(),
            admin_note: `NowPayBD: ${status}`,
          })
          .eq('id', transactionId)

        return new Response(
          JSON.stringify({ success: true, status: 'rejected' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      return new Response(
        JSON.stringify({ success: true, status: 'pending' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } else {
      // This is a user-initiated verification request - requires JWT auth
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

      const token = authHeader!.replace('Bearer ', '');
      const { data: claimsData, error: userError } = await supabase.auth.getClaims(token)
      if (userError || !claimsData?.claims) {
        return new Response(
          JSON.stringify({ error: 'Invalid token' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const userId = claimsData.claims.sub as string
      const { transactionId, nowpaybdTransactionId }: VerifyRequest = JSON.parse(rawBody)

      if (!transactionId || !nowpaybdTransactionId) {
        return new Response(
          JSON.stringify({ error: 'Missing transaction IDs' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get transaction - must belong to the authenticated user
      const { data: transaction, error: txError } = await supabaseAdmin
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

      if (transaction.status !== 'pending') {
        return new Response(
          JSON.stringify({ 
            success: true, 
            status: transaction.status,
            message: 'Transaction already processed' 
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check for duplicate
      const { data: existingTx } = await supabaseAdmin
        .from('transactions')
        .select('id')
        .eq('external_transaction_id', nowpaybdTransactionId)
        .not('id', 'eq', transactionId)
        .maybeSingle()

      if (existingTx) {
        return new Response(
          JSON.stringify({ error: 'Duplicate transaction detected' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Verify with NowPayBD API
      const verifyResponse = await fetch('https://pay.nowpaybd.com/api/payment/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'API-KEY': apiKey,
          'SECRET-KEY': secretKey,
          'BRAND-KEY': brandKey,
        },
        body: JSON.stringify({ transaction_id: nowpaybdTransactionId }),
      })

      const verifyData = await verifyResponse.json()
      console.log('NowPayBD verify response:', verifyData)

      // SECURITY: Only update to pending - never auto-approve from user request
      // Balance crediting should only happen via verified webhook
      if (verifyData.status === 'COMPLETED') {
        // Store external ID but require webhook for approval
        await supabaseAdmin
          .from('transactions')
          .update({
            external_transaction_id: nowpaybdTransactionId,
            admin_note: `User verified COMPLETED status. Awaiting webhook confirmation.`,
          })
          .eq('id', transactionId)

        return new Response(
          JSON.stringify({
            success: true,
            status: 'pending',
            message: 'Payment verified as completed. Processing confirmation...',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )

      } else if (verifyData.status === 'PENDING') {
        await supabaseAdmin
          .from('transactions')
          .update({ external_transaction_id: nowpaybdTransactionId })
          .eq('id', transactionId)

        return new Response(
          JSON.stringify({
            success: true,
            status: 'pending',
            message: 'Payment is still processing',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )

      } else {
        // Mark as rejected for failed statuses
        await supabaseAdmin
          .from('transactions')
          .update({
            status: 'rejected',
            external_transaction_id: nowpaybdTransactionId,
            processed_at: new Date().toISOString(),
            admin_note: `Payment failed: ${verifyData.message || verifyData.status || 'Unknown'}`,
          })
          .eq('id', transactionId)

        return new Response(
          JSON.stringify({
            success: false,
            status: 'rejected',
            message: verifyData.message || 'Payment verification failed',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

  } catch (error) {
    console.error('Payment verification error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})