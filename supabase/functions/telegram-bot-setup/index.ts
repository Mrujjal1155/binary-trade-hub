// One-time setup: registers the webhook URL with Telegram, sets bot commands,
// and configures the persistent Mini App menu button. Call once after deploy.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

const APP_URL = "https://binarytrade26.lovable.app";

async function tg(method: string, body: unknown, botToken: string) {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const webhookSecret = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!botToken || !webhookSecret || !supabaseUrl) {
    return new Response(JSON.stringify({ error: "Missing env" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const webhookUrl = `${supabaseUrl}/functions/v1/telegram-bot-webhook`;

  const results: Record<string, unknown> = {};

  results.setWebhook = await tg("setWebhook", {
    url: webhookUrl,
    secret_token: webhookSecret,
    allowed_updates: ["message", "edited_message", "callback_query"],
    drop_pending_updates: true,
  }, botToken);

  results.setMyCommands = await tg("setMyCommands", {
    commands: [
      { command: "start", description: "🚀 Open main menu" },
      { command: "trade", description: "📈 Open trading terminal" },
      { command: "deposit", description: "💰 Add funds" },
      { command: "menu", description: "📋 Show all options" },
      { command: "support", description: "🆘 Contact support" },
      { command: "help", description: "❓ Get help" },
    ],
  }, botToken);

  results.setChatMenuButton = await tg("setChatMenuButton", {
    menu_button: {
      type: "web_app",
      text: "Trade Now",
      web_app: { url: `${APP_URL}/trading` },
    },
  }, botToken);

  results.getWebhookInfo = await tg("getWebhookInfo", {}, botToken);

  return new Response(JSON.stringify(results, null, 2), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
