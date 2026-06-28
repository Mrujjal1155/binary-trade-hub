// Telegram Bot webhook handler.
// Responds to /start with a Mini App launch menu and inline buttons for
// trading, community, channel and support.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-telegram-bot-api-secret-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const APP_URL = "https://binarytrade26.lovable.app";
const COMMUNITY_URL = "https://t.me/BitoriaOption"; // change to actual group later
const CHANNEL_URL = "https://t.me/BitoriaOption";   // change to actual channel later
const SUPPORT_URL = "https://t.me/BitoriaSupport";  // change to actual support later

const WELCOME = (name: string) =>
  `👋 Welcome ${name ? name : "Trader"} to <b>Bitoria Option</b>!\n\n` +
  `🚀 The fastest binary options trading platform — trade Forex & Crypto with up to <b>92% profit</b>.\n\n` +
  `✨ <b>What you get:</b>\n` +
  `• Free $10,000 demo account\n` +
  `• Real-time charts & 100+ assets\n` +
  `• Copy trading & live tournaments\n` +
  `• Instant deposits & withdrawals\n\n` +
  `Tap <b>Trade Now</b> below to start! 👇`;

const menuKeyboard = {
  inline_keyboard: [
    [{ text: "🚀 Trade Now", web_app: { url: `${APP_URL}/trading` } }],
    [
      { text: "💰 Deposit", web_app: { url: `${APP_URL}/wallet?tab=deposit` } },
      { text: "💸 Withdraw", web_app: { url: `${APP_URL}/wallet?tab=withdraw` } },
    ],
    [
      { text: "📊 Dashboard", web_app: { url: `${APP_URL}/dashboard` } },
      { text: "🏆 Tournaments", web_app: { url: `${APP_URL}/tournaments` } },
    ],
    [
      { text: "👥 Copy Trading", web_app: { url: `${APP_URL}/copy-trading` } },
      { text: "📈 Signals", web_app: { url: `${APP_URL}/signals` } },
    ],
    [
      { text: "🎁 Referral", web_app: { url: `${APP_URL}/referral` } },
      { text: "👤 Profile", web_app: { url: `${APP_URL}/profile` } },
    ],
    [
      { text: "💬 Community", url: COMMUNITY_URL },
      { text: "📢 Channel", url: CHANNEL_URL },
    ],
    [
      { text: "🆘 Support", url: SUPPORT_URL },
      { text: "❓ Help", callback_data: "help" },
    ],
  ],
};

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
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  const expected = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
  const got = req.headers.get("x-telegram-bot-api-secret-token");
  if (!expected || got !== expected) {
    return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  }

  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!botToken) return new Response("Not configured", { status: 500, headers: corsHeaders });

  let update: any;
  try { update = await req.json(); } catch { return new Response("ok"); }

  try {
    const message = update.message ?? update.edited_message;
    const callback = update.callback_query;

    if (message?.text) {
      const chatId = message.chat.id;
      const text = (message.text as string).trim();
      const firstName = message.from?.first_name ?? "";

      if (text.startsWith("/start") || text.startsWith("/menu")) {
        await tg("sendMessage", {
          chat_id: chatId,
          text: WELCOME(firstName),
          parse_mode: "HTML",
          reply_markup: menuKeyboard,
          disable_web_page_preview: true,
        }, botToken);
      } else if (text.startsWith("/help")) {
        await tg("sendMessage", {
          chat_id: chatId,
          text:
            "❓ <b>Help</b>\n\n" +
            "• /start — Open main menu\n" +
            "• /menu — Show all options\n" +
            "• /trade — Open trading terminal\n" +
            "• /deposit — Add funds\n" +
            "• /support — Contact support\n\n" +
            "Need more help? Tap <b>Support</b> in the menu.",
          parse_mode: "HTML",
          reply_markup: menuKeyboard,
        }, botToken);
      } else if (text.startsWith("/trade")) {
        await tg("sendMessage", {
          chat_id: chatId,
          text: "🚀 Tap below to open the trading terminal:",
          reply_markup: { inline_keyboard: [[{ text: "📈 Open Trading", web_app: { url: `${APP_URL}/trading` } }]] },
        }, botToken);
      } else if (text.startsWith("/deposit")) {
        await tg("sendMessage", {
          chat_id: chatId,
          text: "💰 Tap below to add funds to your account:",
          reply_markup: { inline_keyboard: [[{ text: "💰 Deposit Now", web_app: { url: `${APP_URL}/wallet?tab=deposit` } }]] },
        }, botToken);
      } else if (text.startsWith("/support")) {
        await tg("sendMessage", {
          chat_id: chatId,
          text: "🆘 Need help? Contact our support team:",
          reply_markup: { inline_keyboard: [[{ text: "💬 Open Support", url: SUPPORT_URL }]] },
        }, botToken);
      } else {
        // Default: re-show menu
        await tg("sendMessage", {
          chat_id: chatId,
          text: "Tap a button below 👇",
          reply_markup: menuKeyboard,
        }, botToken);
      }
    } else if (callback) {
      const chatId = callback.message?.chat?.id;
      const data = callback.data as string;
      await tg("answerCallbackQuery", { callback_query_id: callback.id }, botToken);
      if (data === "help" && chatId) {
        await tg("sendMessage", {
          chat_id: chatId,
          text:
            "❓ <b>Help</b>\n\n" +
            "• Tap <b>Trade Now</b> to open the platform\n" +
            "• Use <b>Deposit</b> to add funds\n" +
            "• Join our <b>Community</b> for tips & updates\n" +
            "• <b>Support</b> is available 24/7",
          parse_mode: "HTML",
          reply_markup: menuKeyboard,
        }, botToken);
      }
    }
  } catch (e) {
    console.error("webhook error", e);
  }

  // Always 200 so Telegram doesn't retry
  return new Response(JSON.stringify({ ok: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
