// Check if origin is allowed
const isAllowedOrigin = (origin: string | null | undefined): boolean => {
  if (!origin) return false;
  if (origin.endsWith('.lovable.app') || origin.endsWith('.lovableproject.com')) return true;
  if (origin.endsWith('.vercel.app')) return true;
  if (origin === 'https://bitoria.net' || origin === 'https://www.bitoria.net') return true;
  if (origin === 'http://localhost:5173' || origin === 'http://localhost:3000') return true;
  return false;
};

export const getCorsHeaders = (origin?: string | null): Record<string, string> => {
  const allowedOrigin = origin && isAllowedOrigin(origin) ? origin : 'https://binarytrade26.lovable.app';
  
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
};

// For webhook endpoints that need to accept requests from external services
export const webhookCorsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-nowpayments-sig, x-signature',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
