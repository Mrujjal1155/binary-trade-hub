import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { createLogger, extractHeaders } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  const logger = createLogger('process-copy-investments');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/process-copy-investments', extractHeaders(req));
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // ========== SECURITY: Allow CRON_SECRET or valid JWT ==========
    const cronSecret = Deno.env.get("CRON_SECRET");
    const providedSecret = req.headers.get("x-cron-secret");
    const authHeader = req.headers.get("authorization");
    
    const hasCronSecret = cronSecret && providedSecret === cronSecret;
    let hasValidJwt = false;
    
    if (authHeader && !hasCronSecret) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
      
      if (supabaseUrl && supabaseAnonKey) {
        try {
          const token = authHeader.replace('Bearer ', '');
          const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader } }
          });
          const { data, error } = await tempClient.auth.getClaims(token);
          hasValidJwt = !!data?.claims?.sub && !error;
          if (hasValidJwt) {
            const userId = data.claims.sub;
            logger.setUserId(userId);
            logger.info('Authenticated via JWT', { user_id: userId });
          }
        } catch (e) {
          logger.warn('JWT validation failed', { error: e instanceof Error ? e.message : String(e) });
          hasValidJwt = false;
        }
      }
    }
    
    if (hasCronSecret) {
      logger.info('Authenticated via CRON_SECRET');
    }
    
    if (!hasCronSecret && !hasValidJwt) {
      logger.warn('Unauthorized access attempt');
      logger.logResponse(401);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    // ================================================

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    });

    logger.info('Calling process_copy_investment_completion RPC');
    const startTime = Date.now();

    // Call the database function to process completed investments
    const { error } = await supabase.rpc("process_copy_investment_completion");

    if (error) {
      logger.error('Failed to process copy investments', error);
      throw error;
    }

    logger.logPerformance('process_copy_investment_completion', Date.now() - startTime);

    // Process copy trade commissions for completed profitable investments
    const { data: completedInvestments } = await supabase
      .from('copy_investments')
      .select('id, user_id, profit, is_demo, completed_at')
      .eq('status', 'completed')
      .gt('profit', 0)
      .eq('is_demo', false)
      .gte('completed_at', new Date(Date.now() - 5 * 60 * 1000).toISOString());

    if (completedInvestments && completedInvestments.length > 0) {
      logger.info(`Processing copy trade commissions for ${completedInvestments.length} investments`);
      for (const inv of completedInvestments) {
        try {
          await supabase.rpc('process_copy_trade_commission', {
            p_user_id: inv.user_id,
            p_profit_amount: inv.profit!,
            p_investment_id: inv.id,
          });
        } catch (e) {
          logger.warn('Commission processing failed for investment', { id: inv.id, error: e instanceof Error ? e.message : String(e) });
        }
      }
    }

    logger.info('Successfully processed copy investments');
    logger.logResponse(200);

    return new Response(
      JSON.stringify({ success: true, message: "Processed copy investments" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Unhandled error', error);
    logger.logResponse(500);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
