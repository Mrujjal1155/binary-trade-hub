import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { createLogger, extractHeaders } from "../_shared/logger.ts";

// Allowed origins - production and preview
const allowedOrigins = [
  'https://binarytrade26.lovable.app',
  'https://id-preview--62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovable.app',
  'https://62c7ece5-4529-4cd5-836f-ab07adf0a7ba.lovableproject.com',
  'http://localhost:5173',
  'http://localhost:3000',
];

const getCorsHeaders = (origin?: string | null) => {
  const allowedOrigin = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
};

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
          const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
            global: { headers: { Authorization: authHeader } }
          });
          const { data: { user }, error } = await tempClient.auth.getUser();
          hasValidJwt = !!user && !error;
          if (hasValidJwt) {
            logger.setUserId(user!.id);
            logger.info('Authenticated via JWT', { user_id: user!.id });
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
