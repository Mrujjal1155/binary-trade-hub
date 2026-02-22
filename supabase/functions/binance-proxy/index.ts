import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    let endpoint: string | null = null;
    const params: Record<string, string> = {};

    if (req.method === 'POST') {
      // Accept params from JSON body
      const body = await req.json();
      endpoint = body.endpoint;
      for (const [key, value] of Object.entries(body)) {
        if (key !== 'endpoint') {
          params[key] = String(value);
        }
      }
    } else {
      // GET: params from query string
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

    // Whitelist allowed endpoints
    const allowedEndpoints = ['klines', 'ticker/price', 'ticker/24hr'];
    if (!allowedEndpoints.includes(endpoint)) {
      return new Response(JSON.stringify({ error: 'Endpoint not allowed' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Build Binance API URL
    const binanceUrl = new URL(`https://api.binance.com/api/v3/${endpoint}`);
    for (const [key, value] of Object.entries(params)) {
      binanceUrl.searchParams.set(key, value);
    }

    console.log(`Proxying to: ${binanceUrl.toString()}`);

    const response = await fetch(binanceUrl.toString(), {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });

    const data = await response.text();

    // If Binance returns a non-success status (e.g. 451 geo-restriction),
    // return a proper error response so clients can handle fallback gracefully
    if (!response.ok) {
      console.warn(`Binance API returned ${response.status}: ${data}`);
      return new Response(
        JSON.stringify({ error: `Binance API error: ${response.status}`, status: response.status, details: data }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(data, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Binance proxy error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
