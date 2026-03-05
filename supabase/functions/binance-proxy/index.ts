import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 500;
const REQUEST_TIMEOUT_MS = 8000;

async function fetchWithRetry(url: string, retryAttempt = 1): Promise<{ data: string; status: number }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.text();

    if (response.status >= 400 && response.status < 500) {
      console.warn(`Binance API client error ${response.status}: ${data}`);
      return { data, status: response.status };
    }

    if (!response.ok) {
      throw new Error(`Binance API returned ${response.status}`);
    }

    return { data, status: 200 };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const isAbort = errMsg.includes('abort') || errMsg.includes('signal');
    const label = isAbort ? 'timeout' : 'error';

    console.warn(`Binance proxy ${label} (attempt ${retryAttempt}/${MAX_RETRIES}): ${errMsg}`);

    if (retryAttempt >= MAX_RETRIES) {
      throw new Error(`Binance API unavailable after ${MAX_RETRIES} attempts: ${errMsg}`);
    }

    const backoff = INITIAL_BACKOFF_MS * Math.pow(2, retryAttempt - 1);
    await new Promise(resolve => setTimeout(resolve, backoff));

    return fetchWithRetry(url, retryAttempt + 1);
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    let endpoint: string | null = null;
    const params: Record<string, string> = {};

    if (req.method === 'POST') {
      const body = await req.json();
      endpoint = body.endpoint;
      for (const [key, value] of Object.entries(body)) {
        if (key !== 'endpoint') {
          params[key] = String(value);
        }
      }
    } else {
      endpoint = url.searchParams.get('endpoint');
      for (const [key, value] of url.searchParams.entries()) {
        if (key !== 'endpoint') {
          params[key] = value;
        }
      }
    }

    if (!endpoint) {
      return new Response(JSON.stringify({ error: 'Missing endpoint parameter' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const allowedEndpoints = ['klines', 'ticker/price', 'ticker/24hr'];
    if (!allowedEndpoints.includes(endpoint)) {
      return new Response(JSON.stringify({ error: 'Endpoint not allowed' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // BATCH MODE: If 'symbols' param is provided (comma-separated), fetch all in parallel
    if (endpoint === 'ticker/price' && params.symbols) {
      const symbolList = params.symbols.split(',').map(s => s.trim()).filter(Boolean);
      
      if (symbolList.length === 0) {
        return new Response(JSON.stringify({ error: 'Empty symbols list' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Use Binance batch ticker endpoint
      const binanceUrl = `https://api.binance.com/api/v3/ticker/price?symbols=${encodeURIComponent(JSON.stringify(symbolList))}`;
      console.info(`Proxying batch to: ${binanceUrl}`);

      const { data, status } = await fetchWithRetry(binanceUrl);

      if (status >= 400 && status < 500) {
        return new Response(
          JSON.stringify({ error: `Binance API error: ${status}`, status, geo_restricted: status === 451, details: data }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(data, {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // SINGLE MODE: Original behavior
    const binanceUrl = new URL(`https://api.binance.com/api/v3/${endpoint}`);
    for (const [key, value] of Object.entries(params)) {
      binanceUrl.searchParams.set(key, value);
    }

    console.info(`Proxying to: ${binanceUrl.toString()}`);

    const { data, status } = await fetchWithRetry(binanceUrl.toString());

    if (status >= 400 && status < 500) {
      return new Response(
        JSON.stringify({ error: `Binance API error: ${status}`, status, geo_restricted: status === 451, details: data }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(data, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('Binance proxy final error:', errMsg);
    return new Response(JSON.stringify({ error: errMsg }), {
      status: 502,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
