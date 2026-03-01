import { getCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'));

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY is not configured');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { category } = await req.json().catch(() => ({ category: 'all' }));
    const cacheKey = `news_${category}_${new Date().toISOString().split('T')[0]}`;

    // Check cache first
    const { data: cached } = await supabase
      .from('cached_news')
      .select('articles, expires_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();

    if (cached && new Date(cached.expires_at) > new Date()) {
      return new Response(
        JSON.stringify({ success: true, articles: cached.articles, cached: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate fresh news via AI
    const today = new Date().toISOString().split('T')[0];
    const prompt = `You are a financial news reporter. Generate exactly 6 REAL, current, and factual market news headlines and summaries for today (${today}). 

Rules:
- Use ONLY real, verifiable market data and events that are currently happening or very recently happened
- Include real price levels, percentage changes, and market movements
- Mix of crypto news (Bitcoin, Ethereum, Solana, XRP) and forex news (EUR/USD, GBP/USD, USD/JPY)
- Each article must have: title, excerpt (2-3 sentences), category ("Crypto News" or "Forex News"), readTime
- Make it sound like Bloomberg/Reuters professional financial reporting
- Do NOT invent fake prices or events - use realistic current market context
${category !== 'all' ? `- Focus on ${category} news only` : ''}

Return ONLY a valid JSON array with this exact structure, no markdown or extra text:
[
  {
    "slug": "kebab-case-slug",
    "title": "Professional headline here",
    "excerpt": "2-3 sentence summary with real data points",
    "category": "Crypto News" or "Forex News",
    "readTime": "3 min read",
    "date": "${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}"
  }
]`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are a professional financial news API. Return only valid JSON arrays. No markdown formatting.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI gateway error [${response.status}]: ${errText}`);
    }

    const aiData = await response.json();
    let content = aiData.choices?.[0]?.message?.content || '[]';
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const articles = JSON.parse(content);

    // Save to cache (upsert)
    await supabase
      .from('cached_news')
      .upsert({
        cache_key: cacheKey,
        articles,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      }, { onConflict: 'cache_key' });

    return new Response(
      JSON.stringify({ success: true, articles, cached: false }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error fetching market news:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage, articles: [] }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});