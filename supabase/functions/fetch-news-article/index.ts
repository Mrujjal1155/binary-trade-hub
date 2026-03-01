import { corsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY is not configured');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { title, category } = await req.json();

    if (!title) {
      return new Response(
        JSON.stringify({ success: false, error: 'Title is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate slug from title
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').substring(0, 80);

    // Check cache first
    const { data: cached } = await supabase
      .from('cached_news_articles')
      .select('article_data, expires_at')
      .eq('slug', slug)
      .single();

    if (cached && new Date(cached.expires_at) > new Date()) {
      return new Response(
        JSON.stringify({ success: true, article: cached.article_data, cached: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate fresh article via AI
    const today = new Date().toISOString().split('T')[0];
    const prompt = `You are a professional financial journalist. Write a detailed, factual news article about this topic:

Title: "${title}"
Category: ${category}
Date: ${today}

Rules:
- Write 4-6 paragraphs of professional, factual content
- Include real market data, price levels, and percentage changes where relevant
- Reference real institutions, analysts, or market events
- Use a Bloomberg/Reuters professional tone
- Include key takeaways or market implications
- Do NOT invent fake quotes from specific named individuals
- Use realistic current market context

Return ONLY valid JSON with this structure, no markdown:
{
  "title": "${title}",
  "description": "SEO meta description in one sentence",
  "date": "${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}",
  "category": "${category}",
  "content_html": "<div class='space-y-6'><p>paragraph...</p><h2 class='text-2xl font-bold text-foreground'>Section Title</h2><p>more content...</p></div>"
}`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are a professional financial news article writer. Return only valid JSON. No markdown formatting.' },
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
    let content = aiData.choices?.[0]?.message?.content || '{}';
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const article = JSON.parse(content);

    // Save to cache (upsert)
    await supabase
      .from('cached_news_articles')
      .upsert({
        slug,
        title,
        category: category || 'Crypto News',
        article_data: article,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(), // 6 hours
      }, { onConflict: 'slug' });

    return new Response(
      JSON.stringify({ success: true, article, cached: false }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error generating article:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
