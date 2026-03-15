import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface SmtpSettings {
  host: string;
  port: string;
  encryption: string;
  username: string;
  password: string;
  from_name: string;
  from_email: string;
}

interface BrandingSettings {
  siteName?: string;
  logoUrl?: string;
}

interface CustomTemplate {
  subject: string;
  heading: string;
  body: string;
  buttonText: string;
  buttonUrl: string;
}

type NotificationType = "registration" | "deposit_approved" | "deposit_rejected" | "withdrawal_approved" | "withdrawal_rejected" | "kyc_approved" | "kyc_rejected" | "copy_trade_commission" | "copy_trade_completed";

function replaceVars(text: string, vars: Record<string, string>): string {
  let result = text;
  for (const [key, val] of Object.entries(vars)) {
    result = result.split(`{{${key}}}`).join(val);
  }
  // Handle conditional blocks {{#key}}...{{/key}}
  result = result.replace(/\{\{#(\w+)\}\}(.*?)\{\{\/\1\}\}/gs, (_, key, content) => {
    return vars[key] ? content.split(`{{${key}}}`).join(vars[key]) : '';
  });
  return result;
}

function buildEmailHtml(
  heading: string,
  body: string,
  buttonText: string,
  branding: BrandingSettings
): string {
  const siteName = branding.siteName || "Bitoria Option";
  const logoUrl = branding.logoUrl || "";
  const year = new Date().getFullYear();
  const bodyHtml = body.replace(/\n/g, '<br/>');

  const logoHtml = logoUrl
    ? `<img src="${logoUrl}" alt="${siteName}" style="max-height:48px;margin-bottom:16px;" />`
    : `<h1 style="margin:0 0 16px;font-size:28px;font-weight:800;color:#6366f1;">${siteName}</h1>`;

  const buttonHtml = buttonText
    ? `<table cellpadding="0" cellspacing="0" style="margin:20px auto 0;">
       <tr><td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:10px;padding:14px 36px;">
       <a href="#" style="color:#fff;text-decoration:none;font-weight:700;font-size:15px;">${buttonText}</a>
       </td></tr></table>`
    : '';

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f0f14;font-family:'Segoe UI',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f14;padding:40px 16px;">
<tr><td align="center">
<table width="100%" style="max-width:560px;background:#1a1a24;border-radius:16px;overflow:hidden;border:1px solid #2a2a3a;">
<tr><td style="background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#a855f7 100%);padding:32px 32px 28px;text-align:center;">
${logoHtml}
<h2 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">${heading}</h2>
</td></tr>
<tr><td style="padding:32px;color:#e2e2ef;font-size:15px;line-height:1.7;">
${bodyHtml}
${buttonHtml}
</td></tr>
<tr><td style="padding:24px 32px;background:#12121a;text-align:center;border-top:1px solid #2a2a3a;">
<p style="margin:0;color:#6b6b80;font-size:12px;">© ${year} ${siteName}. All rights reserved.</p>
<p style="margin:8px 0 0;color:#4a4a5a;font-size:11px;">This is an automated message. Please do not reply.</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

// Fallback default templates (used if no custom templates saved)
const fallbackTemplates: Record<string, CustomTemplate> = {
  registration: {
    subject: "Welcome to {{siteName}}! 🎉",
    heading: "Welcome Aboard!",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nWelcome to <strong>{{siteName}}</strong>! Your account has been successfully created.\n\nStart exploring the platform, make your first deposit, and begin trading with confidence.',
    buttonText: "Start Trading →",
    buttonUrl: "{{loginUrl}}",
  },
  deposit_approved: {
    subject: "Deposit Approved ✅ - ${{amount}}",
    heading: "Deposit Approved!",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nGreat news! Your deposit of <strong style="color:#22c55e;">${{amount}}</strong> has been <strong style="color:#22c55e;">approved</strong> and credited to your account.\n\nMethod: {{method}}\n\nYour balance has been updated. Happy trading! 🚀',
    buttonText: "View Wallet →",
    buttonUrl: "{{loginUrl}}",
  },
  deposit_rejected: {
    subject: "Deposit Rejected ❌ - ${{amount}}",
    heading: "Deposit Rejected",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nUnfortunately, your deposit request of <strong>${{amount}}</strong> has been <strong style="color:#ef4444;">rejected</strong>.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nIf you believe this was an error, please contact our support team.',
    buttonText: "Contact Support →",
    buttonUrl: "{{loginUrl}}",
  },
  withdrawal_approved: {
    subject: "Withdrawal Approved ✅ - ${{amount}}",
    heading: "Withdrawal Approved!",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nYour withdrawal request of <strong style="color:#22c55e;">${{amount}}</strong> has been <strong style="color:#22c55e;">approved</strong> and is being processed.\n\nMethod: {{method}}\n\nThe funds will be transferred to your account shortly.',
    buttonText: "View Transactions →",
    buttonUrl: "{{loginUrl}}",
  },
  withdrawal_rejected: {
    subject: "Withdrawal Rejected ❌ - ${{amount}}",
    heading: "Withdrawal Rejected",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nYour withdrawal request of <strong>${{amount}}</strong> has been <strong style="color:#ef4444;">rejected</strong>.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nYour balance has been refunded. Contact support if you need assistance.',
    buttonText: "Contact Support →",
    buttonUrl: "{{loginUrl}}",
  },
  kyc_approved: {
    subject: "KYC Verified ✅ - Identity Approved",
    heading: "KYC Verification Approved!",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nGreat news! Your identity verification ({{document_type}}) has been <strong style="color:#22c55e;">approved</strong>.\n\nYou now have full access to all platform features. Happy trading! 🚀',
    buttonText: "Start Trading →",
    buttonUrl: "{{loginUrl}}",
  },
  kyc_rejected: {
    subject: "KYC Rejected ❌ - Verification Failed",
    heading: "KYC Verification Rejected",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nUnfortunately, your identity verification ({{document_type}}) has been <strong style="color:#ef4444;">rejected</strong>.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nPlease re-submit your documents with clear images. Contact support if you need help.',
    buttonText: "Re-submit KYC →",
    buttonUrl: "{{loginUrl}}",
  },
  copy_trade_commission: {
    subject: "Copy Trade Commission Earned! 💰 +${{amount}}",
    heading: "Commission Earned!",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nYou just earned a <strong style="color:#22c55e;">copy trade commission</strong> of <strong style="color:#22c55e;">${{amount}}</strong>!\n\nLevel: {{level}}\nCommission Rate: {{percentage}}%\nProfit Reference: ${{reference_amount}}\n\nYour referral wallet has been credited. Keep sharing to earn more! 🚀',
    buttonText: "View Referral Wallet →",
    buttonUrl: "{{loginUrl}}",
  },
  copy_trade_completed: {
    subject: "Copy Trade Completed - {{result}} ${{profit}}",
    heading: "Copy Trade Result 📊",
    body: 'Hello <strong style="color:#a78bfa;">{{name}}</strong>,\n\nYour copy trade has been <strong>completed</strong>!\n\n<strong>📊 Trade Summary</strong>\nTrader: <strong>{{trader_name}}</strong>\nCopy Trade Amount: <strong>${{amount}}</strong>\nDuration: {{duration}}\n\n<strong>💰 Total Profit</strong>\n<strong style="color:{{profit_color}};">{{profit_sign}}${{profit}} USD</strong>\n{{profit_percentage}}%\n\n<strong>📈 Trading Activity</strong>\nTrades: {{total_trades}} | Win Rate: {{win_rate}}%\nWins: <strong style="color:#22c55e;">{{winning_trades}}</strong> | Losses: <strong style="color:#ef4444;">{{losing_trades}}</strong>\n\nYour balance has been updated accordingly.',
    buttonText: "View Copy Trades →",
    buttonUrl: "{{loginUrl}}",
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { type, user_id, data } = await req.json() as {
      type: NotificationType;
      user_id: string;
      data?: Record<string, any>;
    };

    if (!type || !user_id) {
      throw new Error("Missing required fields: type, user_id");
    }

    // Get user email
    const { data: { user }, error: userError } = await supabase.auth.admin.getUserById(user_id);
    if (userError || !user?.email) {
      console.error("Could not get user email:", userError);
      throw new Error("User email not found");
    }

    // Get user profile name
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user_id)
      .maybeSingle();

    // Get SMTP settings
    const { data: smtpRow } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "email_smtp_settings")
      .maybeSingle();

    if (!smtpRow) {
      console.log("SMTP not configured, skipping email");
      return new Response(JSON.stringify({ success: false, reason: "SMTP not configured" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const smtp = smtpRow.value as unknown as SmtpSettings;
    if (!smtp.host || !smtp.username || !smtp.password) {
      console.log("Incomplete SMTP config, skipping email");
      return new Response(JSON.stringify({ success: false, reason: "Incomplete SMTP" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get branding
    const { data: brandingRow } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "branding")
      .maybeSingle();

    const branding = (brandingRow?.value as unknown as BrandingSettings) || {};

    // Get custom templates
    const { data: templatesRow } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "email_templates")
      .maybeSingle();

    const customTemplates = templatesRow?.value as unknown as Record<string, CustomTemplate> | null;
    const template: CustomTemplate = customTemplates?.[type] || fallbackTemplates[type] || fallbackTemplates.registration;

    // Build variable map
    const siteName = branding.siteName || "Bitoria Option";
    const vars: Record<string, string> = {
      name: profile?.full_name || user.email?.split("@")[0] || "Trader",
      email: user.email!,
      siteName,
      amount: data?.amount ? Number(data.amount).toFixed(2) : "0.00",
      method: data?.method || "N/A",
      note: data?.note || "",
      document_type: data?.document_type || "Document",
      level: data?.level ? `Level ${data.level}` : "Level 1",
      percentage: data?.percentage ? String(data.percentage) : "0",
      reference_amount: data?.reference_amount ? Number(data.reference_amount).toFixed(2) : "0.00",
      loginUrl: Deno.env.get("SITE_URL") || `${supabaseUrl.replace('.supabase.co', '.lovable.app')}`,
      trader_name: data?.trader_name || "Trader",
      duration: data?.duration || "N/A",
      profit: data?.profit ? Math.abs(Number(data.profit)).toFixed(2) : "0.00",
      profit_sign: data?.profit && Number(data.profit) >= 0 ? "+" : "-",
      profit_color: data?.profit && Number(data.profit) >= 0 ? "#22c55e" : "#ef4444",
      profit_percentage: data?.profit_percentage ? (Number(data.profit_percentage) >= 0 ? "+" : "") + Number(data.profit_percentage).toFixed(2) : "0.00",
      result: data?.profit && Number(data.profit) >= 0 ? "Profit" : "Loss",
      total_trades: data?.total_trades ? String(data.total_trades) : "0",
      win_rate: data?.win_rate ? String(data.win_rate) : "0",
      winning_trades: data?.winning_trades ? String(data.winning_trades) : "0",
      losing_trades: data?.losing_trades ? String(data.losing_trades) : "0",
    };

    const subject = replaceVars(template.subject, vars);
    const heading = replaceVars(template.heading, vars);
    const body = replaceVars(template.body, vars);
    const buttonText = replaceVars(template.buttonText, vars);
    const html = buildEmailHtml(heading, body, buttonText, branding);

    // Send email
    const { SMTPClient } = await import("https://deno.land/x/denomailer@1.6.0/mod.ts");

    const client = new SMTPClient({
      connection: {
        hostname: smtp.host,
        port: parseInt(smtp.port || "465"),
        tls: smtp.encryption === "ssl",
        auth: {
          username: smtp.username,
          password: smtp.password,
        },
      },
    });

    await client.send({
      from: smtp.from_email ? `${smtp.from_name || ""} <${smtp.from_email}>` : smtp.username,
      to: user.email,
      subject,
      content: "auto",
      html,
    });

    await client.close();

    console.log(`✅ ${type} email sent to ${user.email}`);
    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Notification email error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
