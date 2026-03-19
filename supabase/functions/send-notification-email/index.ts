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
  let color = '';
  let bgColor = '';
  let borderColor = '';
  let symbol = '';

  if (h.includes('approved') || h.includes('welcome') || h.includes('earned')) {
    color = '#22c55e'; bgColor = '#0a2618'; borderColor = '#22c55e44'; symbol = '&#10003;';
  } else if (h.includes('rejected')) {
    color = '#ef4444'; bgColor = '#2a0f0f'; borderColor = '#ef444444'; symbol = '&#10007;';
  } else if (h.includes('completed')) {
    color = '#3b82f6'; bgColor = '#0f1a2e'; borderColor = '#3b82f644'; symbol = '&#9733;';
  } else {
    return '';
  }

  const lines: string[] = [];
  lines.push('<table cellpadding="0" cellspacing="0"');
  lines.push(' style="margin:0 auto 20px;">');
  lines.push('<tr><td align="center" valign="middle"');
  lines.push(' class="icon-cell"');
  lines.push(` style="width:56px;height:56px;`);
  lines.push(`border-radius:28px;`);
  lines.push(`background:${bgColor};`);
  lines.push(`border:2px solid ${borderColor};`);
  lines.push(`text-align:center;`);
  lines.push(`font-size:28px;color:${color};`);
  lines.push(`line-height:56px;">`);
  lines.push(symbol);
  lines.push('</td></tr></table>');
  return lines.join('\n');
}

function getHeadingColor(heading: string): string {
  const h = heading.toLowerCase();
  if (h.includes('approved') || h.includes('welcome') || h.includes('earned'))
    return '#22c55e';
  if (h.includes('rejected'))
    return '#ef4444';
  if (h.includes('completed'))
    return '#3b82f6';
  return '#FFFFFF';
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
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  const statusIcon = getStatusIcon(heading);
  const headingColor = getHeadingColor(heading);
  const iconPad = statusIcon ? '8px' : '40px';
  const iconAlign = statusIcon ? 'center' : 'left';

  // Build HTML in short segments to avoid MIME encoding corruption
  const p: string[] = [];

  p.push('<!DOCTYPE html>');
  p.push('<html><head><meta charset="utf-8">');
  p.push('<meta name="viewport"');
  p.push(' content="width=device-width,initial-scale=1">');
  p.push(`<title>${heading}</title>`);

  // Responsive styles
  p.push('<style type="text/css">');
  p.push('@media only screen and (max-width:620px){');
  p.push('.outer-pad{padding:24px 8px !important}');
  p.push('.card-pad{padding-left:20px !important;');
  p.push('padding-right:20px !important}');
  p.push('.card-heading{font-size:20px !important}');
  p.push('.card-body{font-size:13px !important}');
  p.push('.sec-tip{padding:12px 14px !important}');
  p.push('.logo-name{font-size:17px !important}');
  p.push('.btn-cell{padding:12px 28px !important}');
  p.push('.icon-cell{width:48px !important;');
  p.push('height:48px !important;font-size:24px !important;');
  p.push('line-height:48px !important;');
  p.push('border-radius:24px !important}');
  p.push('}');
  p.push('</style>');
  p.push('</head>');

  p.push('<body style="margin:0;padding:0;background:#080a0e;');
  p.push("font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',");
  p.push("Roboto,'Helvetica Neue',Arial,sans-serif;");
  p.push('-webkit-font-smoothing:antialiased;">');

  // Outer wrapper
  p.push('<table width="100%" cellpadding="0" cellspacing="0"');
  p.push(' style="background:#080a0e;">');
  p.push('<tr><td align="center" class="outer-pad"');
  p.push(' style="padding:48px 16px;">');
  p.push('<table width="100%" style="max-width:580px;"');
  p.push(' cellpadding="0" cellspacing="0">');

  // Header row
  p.push('<tr><td style="padding:0 0 32px;">');
  p.push('<table width="100%" cellpadding="0" cellspacing="0">');
  p.push('<tr>');

  // Logo cell
  p.push('<td style="padding:20px 0;">');
  if (logoUrl) {
    p.push('<table cellpadding="0" cellspacing="0"><tr>');
    p.push('<td style="vertical-align:middle;padding-right:12px;">');
    p.push(`<img src="${logoUrl}"`);
    p.push(` alt="${siteName}" width="44" height="44"`);
    p.push(' style="width:44px;height:44px;border-radius:12px;');
    p.push('object-fit:contain;display:block;border:0;" />');
    p.push('</td>');
    p.push('<td style="vertical-align:middle;">');
    p.push('<span class="logo-name" style="color:#FFFFFF;');
    p.push('font-size:20px;font-weight:800;');
    p.push('letter-spacing:-0.4px;">');
    p.push(`${siteName}</span>`);
    p.push('</td></tr></table>');
  } else {
    p.push('<span class="logo-name" style="color:#FCD535;');
    p.push('font-size:22px;font-weight:800;');
    p.push('letter-spacing:-0.5px;">');
    p.push(`${siteName}</span>`);
  }
  p.push('</td>');

  // Date cell
  p.push('<td style="text-align:right;padding:20px 0;">');
  p.push('<span style="color:#5a6070;font-size:11px;');
  p.push('font-weight:500;letter-spacing:0.3px;');
  p.push(`text-transform:uppercase;">${dateStr}</span>`);
  p.push('</td>');
  p.push('</tr></table>');
  p.push('</td></tr>');

  // Main Card
  p.push('<tr><td style="background:linear-gradient(180deg,');
  p.push('#13151b 0%,#0f1117 100%);border-radius:16px;');
  p.push('border:1px solid #1f2330;overflow:hidden;');
  p.push('box-shadow:0 8px 32px rgba(0,0,0,0.4);">');
  p.push('<table width="100%" cellpadding="0" cellspacing="0">');

  // Golden accent line
  p.push('<tr><td style="height:3px;');
  p.push('background:linear-gradient(90deg,');
  p.push('#FCD535 0%,#F0B90B 50%,#FCD535 100%);');
  p.push('"></td></tr>');

  // Status icon
  if (statusIcon) {
    p.push('<tr><td class="card-pad"');
    p.push(' style="padding:40px 40px 0;');
    p.push(`text-align:center;">${statusIcon}</td></tr>`);
  }

  // Heading
  p.push(`<tr><td class="card-pad"`);
  p.push(` style="padding:${iconPad} 40px 0;`);
  p.push(`text-align:${iconAlign};">`);
  p.push(`<h1 class="card-heading" style="margin:0;`);
  p.push(`color:${headingColor};`);
  p.push('font-size:24px;font-weight:800;');
  p.push(`line-height:1.35;">${heading}</h1>`);
  p.push('</td></tr>');

  // Divider
  p.push('<tr><td class="card-pad"');
  p.push(' style="padding:16px 40px 0;">');
  p.push('<div style="height:1px;');
  p.push('background:linear-gradient(90deg,');
  p.push('transparent,#1f2330,transparent);"></div>');
  p.push('</td></tr>');

  // Body content
  p.push('<tr><td class="card-pad card-body"');
  p.push(' style="padding:20px 40px 36px;');
  p.push('color:#d1d5db;font-size:14px;line-height:1.85;');
  p.push('letter-spacing:0.1px;">');
  p.push(bodyHtml);

  // Button
  if (buttonText) {
    p.push('<table cellpadding="0" cellspacing="0"');
    p.push(' style="margin:28px 0 12px;">');
    p.push('<tr><td class="btn-cell"');
    p.push(' style="background:linear-gradient(135deg,');
    p.push('#FCD535,#F0B90B);border-radius:10px;');
    p.push('padding:14px 40px;');
    p.push('box-shadow:0 4px 14px rgba(252,213,53,0.3);">');
    p.push(`<a href="${buttonUrl || '#'}" style="color:#0b0e11;`);
    p.push('text-decoration:none;font-weight:800;');
    p.push('font-size:14px;letter-spacing:0.3px;');
    p.push(`display:inline-block;">${buttonText}</a>`);
    p.push('</td></tr></table>');
  }
  p.push('</td></tr>');

  // Security notice
  p.push('<tr><td class="card-pad"');
  p.push(' style="padding:0 40px 32px;">');
  p.push('<table width="100%" cellpadding="0" cellspacing="0"');
  p.push(' style="background:#0b0d13;border-radius:12px;');
  p.push('border:1px solid #1a1d28;">');
  p.push('<tr><td class="sec-tip"');
  p.push(' style="padding:16px 20px;">');
  p.push('<table cellpadding="0" cellspacing="0"><tr>');
  p.push('<td style="vertical-align:top;');
  p.push('padding-right:12px;padding-top:1px;">');
  p.push('<div style="width:20px;height:20px;');
  p.push('background:linear-gradient(135deg,#FCD535,#F0B90B);');
  p.push('border-radius:50%;text-align:center;');
  p.push('line-height:20px;font-size:11px;');
  p.push('font-weight:900;color:#0b0e11;">!</div>');
  p.push('</td>');
  p.push('<td style="color:#6b7080;font-size:12px;');
  p.push('line-height:1.6;">');
  p.push('<strong style="color:#c8cbd2;">Security Tip:</strong>');
  p.push(` Never share your password or 2FA codes. ${siteName}`);
  p.push(' will never ask for your credentials via email.');
  p.push('</td></tr></table>');
  p.push('</td></tr></table>');
  p.push('</td></tr>');

  // End main card
  p.push('</table>');
  p.push('</td></tr>');

  // Stay Connected
  p.push('<tr><td style="padding:32px 0 0;text-align:center;">');
  p.push('<p style="margin:0 0 16px;color:#5a6070;');
  p.push('font-size:11px;font-weight:600;');
  p.push('letter-spacing:1px;text-transform:uppercase;">');
  p.push('Stay Connected</p>');
  p.push('<table cellpadding="0" cellspacing="0"');
  p.push(' style="margin:0 auto;"><tr>');
  p.push('<td style="padding:0 6px;">');
  p.push('<a href="https://t.me/BitoriaOption"');
  p.push(' style="display:inline-block;text-decoration:none;">');
  p.push('<table cellpadding="0" cellspacing="0"');
  p.push(' style="border-radius:10px;background:#13151b;');
  p.push('border:1px solid #1f2330;">');
  p.push('<tr><td style="padding:10px 22px;vertical-align:middle;">');
  p.push('<table cellpadding="0" cellspacing="0"><tr>');
  p.push('<td style="vertical-align:middle;padding-right:8px;">');
  p.push('<img src="https://cdn-icons-png.flaticon.com/512/2111/2111646.png"');
  p.push(' alt="Telegram" width="16" height="16"');
  p.push(' style="display:block;width:16px;height:16px;');
  p.push('opacity:0.85;" />');
  p.push('</td>');
  p.push('<td style="vertical-align:middle;">');
  p.push('<span style="color:#c8cbd2;font-size:12px;');
  p.push('font-weight:600;">Telegram</span>');
  p.push('</td></tr></table>');
  p.push('</td></tr></table>');
  p.push('</a></td></tr></table>');
  p.push('</td></tr>');

  // Footer
  p.push('<tr><td style="padding:32px 0 8px;text-align:center;">');
  p.push('<div style="height:1px;');
  p.push('background:linear-gradient(90deg,');
  p.push('transparent,#1a1d28,transparent);');
  p.push('margin-bottom:24px;"></div>');
  p.push('<p style="margin:0;color:#3a3f4d;font-size:11px;');
  p.push('line-height:1.7;letter-spacing:0.2px;">');
  p.push(`&copy; ${year} ${siteName}. All rights reserved.</p>`);
  p.push('<p style="margin:6px 0 0;color:#2a2e3a;font-size:10px;">');
  p.push('This is an automated notification.');
  p.push(' Please do not reply.</p>');
  p.push('</td></tr>');

  // Close outer tables
  p.push('</table>');
  p.push('</td></tr></table>');
  p.push('</body></html>');

  return p.join('\n');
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
