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

type NotificationType = "registration" | "deposit_approved" | "deposit_rejected" | "withdrawal_approved" | "withdrawal_rejected" | "kyc_approved" | "kyc_rejected" | "copy_trade_commission" | "copy_trade_completed" | "deposit_commission" | "trade_commission";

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

function getStatusIcon(heading: string): string {
  const h = heading.toLowerCase();
  if (h.includes('approved') || h.includes('welcome') || h.includes('earned'))
    return `<div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#16a34a22,#16a34a11);border:2px solid #22c55e33;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;">
      <div style="width:56px;height:56px;line-height:56px;text-align:center;font-size:28px;color:#22c55e;">&#10003;</div>
    </div>`;
  if (h.includes('rejected'))
    return `<div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#ef444422,#ef444411);border:2px solid #ef444433;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;">
      <div style="width:56px;height:56px;line-height:56px;text-align:center;font-size:28px;color:#ef4444;">&#10007;</div>
    </div>`;
  if (h.includes('completed'))
    return `<div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#3b82f622,#3b82f611);border:2px solid #3b82f633;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;">
      <div style="width:56px;height:56px;line-height:56px;text-align:center;font-size:26px;color:#3b82f6;">&#9733;</div>
    </div>`;
  return '';
}

function buildEmailHtml(
  heading: string,
  body: string,
  buttonText: string,
  buttonUrl: string,
  branding: BrandingSettings
): string {
  const siteName = branding.siteName || "Bitoria Option";
  const logoUrl = branding.logoUrl || "";
  const year = new Date().getFullYear();
  const bodyHtml = body.replace(/\n/g, '<br/>');
  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const logoHtml = logoUrl
    ? `<table cellpadding="0" cellspacing="0"><tr>
        <td style="vertical-align:middle;padding-right:12px;">
          <img src="${logoUrl}" alt="${siteName}" width="44" height="44" style="width:44px;height:44px;border-radius:12px;object-fit:contain;display:block;border:0;" />
        </td>
        <td style="vertical-align:middle;">
          <span style="color:#FFFFFF;font-size:20px;font-weight:800;letter-spacing:-0.4px;">${siteName}</span>
        </td>
      </tr></table>`
    : `<span style="color:#FCD535;font-size:22px;font-weight:800;letter-spacing:-0.5px;">${siteName}</span>`;

  const buttonHtml = buttonText
    ? `<table cellpadding="0" cellspacing="0" style="margin:28px 0 12px;">
       <tr><td style="background:linear-gradient(135deg,#FCD535,#F0B90B);border-radius:10px;padding:14px 40px;box-shadow:0 4px 14px rgba(252,213,53,0.3);">
       <a href="${buttonUrl || '#'}" style="color:#0b0e11;text-decoration:none;font-weight:800;font-size:14px;letter-spacing:0.3px;display:inline-block;">${buttonText}</a>
       </td></tr></table>`
    : '';

  const statusIcon = getStatusIcon(heading);

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${heading}</title></head>
<body style="margin:0;padding:0;background:#080a0e;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#080a0e;padding:48px 16px;">
<tr><td align="center">
<table width="100%" style="max-width:580px;" cellpadding="0" cellspacing="0">

<!-- Header -->
<tr><td style="padding:0 0 32px;">
<table width="100%" cellpadding="0" cellspacing="0">
<tr>
<td style="padding:20px 0;">${logoHtml}</td>
<td style="text-align:right;padding:20px 0;">
<span style="color:#5a6070;font-size:11px;font-weight:500;letter-spacing:0.3px;text-transform:uppercase;">${dateStr}</span>
</td>
</tr>
</table>
</td></tr>

<!-- Main Card -->
<tr><td style="background:linear-gradient(180deg,#13151b 0%,#0f1117 100%);border-radius:16px;border:1px solid #1f2330;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.4);">
<table width="100%" cellpadding="0" cellspacing="0">

<!-- Golden Accent Line -->
<tr><td style="height:3px;background:linear-gradient(90deg,#FCD535 0%,#F0B90B 50%,#FCD535 100%);"></td></tr>

<!-- Status Icon -->
${statusIcon ? `<tr><td style="padding:40px 40px 0;text-align:center;">${statusIcon}</td></tr>` : ''}

<!-- Heading -->
<tr><td style="padding:${statusIcon ? '8px' : '40px'} 40px 0;text-align:${statusIcon ? 'center' : 'left'};">
<h1 style="margin:0;color:#f0f1f3;font-size:24px;font-weight:800;line-height:1.35;letter-spacing:-0.3px;">${heading}</h1>
</td></tr>

<!-- Divider -->
<tr><td style="padding:16px 40px 0;">
<div style="height:1px;background:linear-gradient(90deg,transparent,#1f2330,transparent);"></div>
</td></tr>

<!-- Body -->
<tr><td style="padding:20px 40px 36px;color:#a0a6b4;font-size:14px;line-height:1.85;letter-spacing:0.1px;">
${bodyHtml}
${buttonHtml}
</td></tr>

<!-- Security Notice -->
<tr><td style="padding:0 40px 32px;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0b0d13;border-radius:12px;border:1px solid #1a1d28;">
<tr><td style="padding:16px 20px;">
<table cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:top;padding-right:12px;padding-top:1px;">
<div style="width:20px;height:20px;background:linear-gradient(135deg,#FCD535,#F0B90B);border-radius:50%;text-align:center;line-height:20px;font-size:11px;font-weight:900;color:#0b0e11;">!</div>
</td>
<td style="color:#6b7080;font-size:12px;line-height:1.6;">
<strong style="color:#c8cbd2;">Security Tip:</strong> Never share your password or 2FA codes. ${siteName} will never ask for your credentials via email.
</td>
</tr></table>
</td></tr></table>
</td></tr>

</table>
</td></tr>

<!-- Social Section -->
<tr><td style="padding:32px 0 0;text-align:center;">
<p style="margin:0 0 16px;color:#5a6070;font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;">Stay Connected</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto;">
<tr>
<td style="padding:0 6px;">
<a href="https://t.me/BitoriaOption" style="display:inline-block;text-decoration:none;">
<table cellpadding="0" cellspacing="0" style="border-radius:10px;background:#13151b;border:1px solid #1f2330;">
<tr><td style="padding:10px 22px;vertical-align:middle;">
<table cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:middle;padding-right:8px;">
<img src="https://cdn-icons-png.flaticon.com/512/2111/2111646.png" alt="Telegram" width="16" height="16" style="display:block;width:16px;height:16px;opacity:0.85;" />
</td>
<td style="vertical-align:middle;">
<span style="color:#c8cbd2;font-size:12px;font-weight:600;">Telegram</span>
</td>
</tr></table>
</td></tr></table>
</a>
</td>
</tr>
</table>
</td></tr>

<!-- Footer -->
<tr><td style="padding:32px 0 8px;text-align:center;">
<div style="height:1px;background:linear-gradient(90deg,transparent,#1a1d28,transparent);margin-bottom:24px;"></div>
<p style="margin:0;color:#3a3f4d;font-size:11px;line-height:1.7;letter-spacing:0.2px;">&copy; ${year} ${siteName}. All rights reserved.</p>
<p style="margin:6px 0 0;color:#2a2e3a;font-size:10px;">This is an automated notification. Please do not reply.</p>
</td></tr>

</table>
</td></tr></table>
</body></html>`;
}

// Fallback default templates (used if no custom templates saved)
const fallbackTemplates: Record<string, CustomTemplate> = {
  registration: {
    subject: "Welcome to {{siteName}} - Account Created",
    heading: "Welcome to {{siteName}}",
    body: 'Dear <strong>{{name}}</strong>,\n\nThank you for registering with <strong>{{siteName}}</strong>. Your account has been successfully created.\n\nYou can now log in to explore the platform, make your first deposit, and start trading.',
    buttonText: "Log In to Your Account",
    buttonUrl: "{{loginUrl}}",
  },
  deposit_approved: {
    subject: "Deposit Approved - ${{amount}}",
    heading: "Deposit Approved",
    body: 'Dear <strong>{{name}}</strong>,\n\nYour deposit of <strong style="color:#22c55e;">${{amount}}</strong> has been approved and credited to your account.\n\nPayment Method: {{method}}\n\nYour updated balance is now available in your wallet.',
    buttonText: "View Wallet",
    buttonUrl: "{{loginUrl}}",
  },
  deposit_rejected: {
    subject: "Deposit Rejected - ${{amount}}",
    heading: "Deposit Request Rejected",
    body: 'Dear <strong>{{name}}</strong>,\n\nYour deposit request of <strong>${{amount}}</strong> has been rejected.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nIf you have any questions, please contact our support team for assistance.',
    buttonText: "Contact Support",
    buttonUrl: "{{loginUrl}}",
  },
  withdrawal_approved: {
    subject: "Withdrawal Approved - ${{amount}}",
    heading: "Withdrawal Approved",
    body: 'Dear <strong>{{name}}</strong>,\n\nYour withdrawal request of <strong style="color:#22c55e;">${{amount}}</strong> has been approved and is now being processed.\n\nPayment Method: {{method}}\n\nThe funds will be transferred to your designated account shortly.',
    buttonText: "View Transactions",
    buttonUrl: "{{loginUrl}}",
  },
  withdrawal_rejected: {
    subject: "Withdrawal Rejected - ${{amount}}",
    heading: "Withdrawal Request Rejected",
    body: 'Dear <strong>{{name}}</strong>,\n\nYour withdrawal request of <strong>${{amount}}</strong> has been rejected.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nYour account balance has been restored. Please contact support if you require further assistance.',
    buttonText: "Contact Support",
    buttonUrl: "{{loginUrl}}",
  },
  kyc_approved: {
    subject: "Identity Verification Approved",
    heading: "KYC Verification Approved",
    body: 'Dear <strong>{{name}}</strong>,\n\nYour identity verification ({{document_type}}) has been successfully approved.\n\nYou now have full access to all platform features and services.',
    buttonText: "Go to Dashboard",
    buttonUrl: "{{loginUrl}}",
  },
  kyc_rejected: {
    subject: "Identity Verification Rejected",
    heading: "KYC Verification Rejected",
    body: 'Dear <strong>{{name}}</strong>,\n\nYour identity verification ({{document_type}}) has been rejected.\n\n{{#note}}Reason: {{note}}{{/note}}\n\nPlease re-submit your documents with clear, legible images. Contact support if you need assistance.',
    buttonText: "Re-submit Documents",
    buttonUrl: "{{loginUrl}}",
  },
  copy_trade_commission: {
    subject: "Commission Earned - ${{amount}}",
    heading: "Commission Earned",
    body: 'Dear <strong>{{name}}</strong>,\n\nA copy trade commission of <strong style="color:#22c55e;">${{amount}}</strong> has been credited to your referral wallet.\n\nLevel: {{level}}\nCommission Rate: {{percentage}}%\nProfit Reference: ${{reference_amount}}',
    buttonText: "View Referral Wallet",
    buttonUrl: "{{loginUrl}}",
  },
  copy_trade_completed: {
    subject: "Copy Trade Completed - {{result}} ${{profit}}",
    heading: "Copy Trade Completed",
    body: 'Dear <strong>{{name}}</strong>,\n\nYour copy trade has been completed. Please find the summary below.\n\n<strong>Trade Summary</strong>\nTrader: <strong>{{trader_name}}</strong>\nInvestment Amount: <strong>${{amount}}</strong>\nDuration: {{duration}}\n\n<strong>Result</strong>\n<strong style="color:{{profit_color}};">{{profit_sign}}${{profit}} USD</strong> ({{profit_percentage}}%)\n\n<strong>Trading Activity</strong>\nTotal Trades: {{total_trades}} | Win Rate: {{win_rate}}%\nWins: <strong style="color:#22c55e;">{{winning_trades}}</strong> | Losses: <strong style="color:#ef4444;">{{losing_trades}}</strong>\n\nYour account balance has been updated accordingly.',
    buttonText: "View Copy Trades",
    buttonUrl: "{{loginUrl}}",
  },
  deposit_commission: {
    subject: "Referral Commission Earned - ${{amount}}",
    heading: "Deposit Commission Earned",
    body: 'Dear <strong>{{name}}</strong>,\n\nGreat news! You have earned a referral commission from a deposit made by one of your referrals.\n\n<strong>Commission Details</strong>\nCommission Amount: <strong style="color:#22c55e;">${{amount}}</strong>\nLevel: {{level}}\nCommission Rate: {{percentage}}%\nDeposit Amount: ${{reference_amount}}\n\nThe commission has been credited to your referral wallet.',
    buttonText: "View Referral Wallet",
    buttonUrl: "{{loginUrl}}",
  },
  trade_commission: {
    subject: "Trade Commission Earned - ${{amount}}",
    heading: "Trade Commission Earned",
    body: 'Dear <strong>{{name}}</strong>,\n\nYou have earned a referral commission from a profitable trade made by one of your referrals.\n\n<strong>Commission Details</strong>\nCommission Amount: <strong style="color:#22c55e;">${{amount}}</strong>\nLevel: {{level}}\nCommission Rate: {{percentage}}%\nTrade Profit: ${{reference_amount}}\n\nThe commission has been credited to your referral wallet.',
    buttonText: "View Referral Wallet",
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
    
    // Ensure logoUrl is a full public URL
    if (branding.logoUrl && !branding.logoUrl.startsWith('http')) {
      // It's a storage path - construct full public URL
      const { data: publicUrlData } = supabase.storage
        .from('branding')
        .getPublicUrl(branding.logoUrl.replace(/^branding\//, ''));
      branding.logoUrl = publicUrlData?.publicUrl || branding.logoUrl;
      console.log("Resolved logo URL:", branding.logoUrl);
    }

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
      loginUrl: Deno.env.get("SITE_URL") || "https://bitoria.net",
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
    const buttonUrl = replaceVars(template.buttonUrl, vars);
    const html = buildEmailHtml(heading, body, buttonText, buttonUrl, branding);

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

    console.log(`[OK] ${type} email sent to ${user.email}`);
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
