import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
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
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
};

serve(async (req) => {
  const logger = createLogger('get-signed-url');
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  logger.logRequest(req.method, '/get-signed-url', extractHeaders(req));
  
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      logger.error('Missing Supabase configuration');
      throw new Error('Missing Supabase configuration');
    }

    // Verify user authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      logger.warn('Authorization header missing');
      logger.logResponse(401);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseAnonKey) {
      logger.error('Missing anon key');
      throw new Error('Missing anon key');
    }

    // Validate JWT
    const token = authHeader.replace('Bearer ', '');
    const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });
    
    const { data: claimsData, error: authError } = await tempClient.auth.getClaims(token);
    
    if (authError || !claimsData?.claims) {
      logger.warn('Invalid authentication token', { error: authError?.message });
      logger.logResponse(401);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const user = { id: claimsData.claims.sub as string, email: claimsData.claims.email as string };
    logger.setUserId(user.id);
    logger.info('User authenticated', { email: user.email });

    // Check if user is admin for KYC documents
    const { data: adminRole } = await tempClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    const isAdmin = !!adminRole;
    logger.debug('Admin check', { is_admin: isAdmin });

    // Get request body
    const { bucket, path, expiresIn = 3600 } = await req.json();

    logger.info('Signed URL request', { bucket, path, expires_in: expiresIn });

    if (!bucket || !path) {
      logger.warn('Missing bucket or path in request');
      logger.logResponse(400);
      return new Response(
        JSON.stringify({ error: 'Missing bucket or path' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // For KYC documents, only allow admin or the owner to access
    if (bucket === 'kyc-documents') {
      const pathParts = path.split('/');
      const fileOwnerId = pathParts[0];

      if (!isAdmin && fileOwnerId !== user.id) {
        logger.warn('Access denied to KYC document', { file_owner_id: fileOwnerId, requester_id: user.id });
        logger.logResponse(403);
        return new Response(
          JSON.stringify({ error: 'Access denied' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // For ticket attachments, check ownership
    if (bucket === 'ticket-attachments') {
      const pathParts = path.split('/');
      const fileOwnerId = pathParts[0];

      if (!isAdmin && fileOwnerId !== user.id) {
        logger.warn('Access denied to ticket attachment', { file_owner_id: fileOwnerId, requester_id: user.id });
        logger.logResponse(403);
        return new Response(
          JSON.stringify({ error: 'Access denied' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Create service client to generate signed URL
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    // Generate signed URL
    const startTime = Date.now();
    const { data, error } = await serviceClient.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn);

    if (error) {
      logger.error('Failed to create signed URL', error, { bucket, path });
      logger.logResponse(500);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    logger.logPerformance('create_signed_url', Date.now() - startTime, { bucket });
    logger.info('Signed URL created successfully', { bucket, path });
    logger.logResponse(200);

    return new Response(
      JSON.stringify({ signedUrl: data.signedUrl }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    logger.error('Unhandled error', error);
    logger.logResponse(500);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
