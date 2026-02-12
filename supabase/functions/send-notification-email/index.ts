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

type NotificationType = "registration" | "deposit_approved" | "deposit_rejected" | "withdrawal_approved" | "withdrawal_rejected";

function getEmailTemplate(
  type: NotificationType,
  data: Record<string, any>,
  branding: BrandingSettings
): { subject: string; html: string } {
  const siteName = branding.siteName || "Bitoria Option";
  const logoUrl = branding.logoUrl || "";
  const year = new Date().getFullYear();

  const logoHtml = logoUrl
    ? `<img src="${logoUrl}" alt="${siteName}" style="max-height:48px;margin-bottom:16px;" />`
    : `<h1 style="margin:0 0 16px;font-size:28px;font-weight:800;color:#6366f1;">${siteName}</h1>`;

  const wrap = (title: string, body: string) => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f0f14;font-family:'Segoe UI',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f14;padding:40px 16px;">
<tr><td align="center">
<table width="100%" style="max-width:560px;background:#1a1a24;border-radius:16px;overflow:hidden;border:1px solid #2a2a3a;">
<!-- Header -->
<tr><td style="background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#a855f7 100%);padding:32px 32px 28px;text-align:center;">
${logoHtml}
<h2 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.3px;">${title}</h2>
</td></tr>
<!-- Body -->
<tr><td style="padding:32px;color:#e2e2ef;font-size:15px;line-height:1.7;">
${body}
</td></tr>
<!-- Footer -->
<tr><td style="padding:24px 32px;background:#12121a;text-align:center;border-top:1px solid #2a2a3a;">
<p style="margin:0;color:#6b6b80;font-size:12px;">© ${year} ${siteName}. All rights reserved.</p>
<p style="margin:8px 0 0;color:#4a4a5a;font-size:11px;">This is an automated message. Please do not reply.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  switch (type) {
    case "registration":
      return {
        subject: `Welcome to ${siteName}! 🎉`,
        html: wrap("Welcome Aboard!", `
          <p style="margin:0 0 16px;">Hello <strong style="color:#a78bfa;">${data.name || "Trader"}</strong>,</p>
          <p style="margin:0 0 16px;">Welcome to <strong>${siteName}</strong>! Your account has been successfully created.</p>
          <div style="background:#12121a;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid #6366f1;">
            <p style="margin:0 0 8px;color:#9ca3af;font-size:13px;text-transform:uppercase;letter-spacing:1px;">Your Account</p>
            <p style="margin:0;color:#e2e2ef;font-size:15px;"><strong>Email:</strong> ${data.email}</p>
          </div>
          <p style="margin:0 0 20px;">Start exploring the platform, make your first deposit, and begin trading with confidence.</p>
          <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
          <tr><td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:10px;padding:14px 36px;">
            <a href="${data.loginUrl || '#'}" style="color:#fff;text-decoration:none;font-weight:700;font-size:15px;">Start Trading →</a>
          </td></tr>
          </table>
        `),
      };

    case "deposit_approved":
      return {
        subject: `Deposit Approved ✅ - $${data.amount}`,
        html: wrap("Deposit Approved!", `
          <p style="margin:0 0 16px;">Hello <strong style="color:#a78bfa;">${data.name || "Trader"}</strong>,</p>
          <p style="margin:0 0 16px;">Great news! Your deposit has been <strong style="color:#22c55e;">approved</strong> and credited to your account.</p>
          <div style="background:#12121a;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid #22c55e;">
            <p style="margin:0 0 8px;color:#9ca3af;font-size:13px;text-transform:uppercase;letter-spacing:1px;">Transaction Details</p>
            <table style="width:100%;color:#e2e2ef;font-size:14px;" cellpadding="4" cellspacing="0">
              <tr><td style="color:#9ca3af;">Amount</td><td style="text-align:right;font-weight:700;color:#22c55e;font-size:18px;">$${Number(data.amount).toFixed(2)}</td></tr>
              <tr><td style="color:#9ca3af;">Method</td><td style="text-align:right;">${data.method || "N/A"}</td></tr>
              <tr><td style="color:#9ca3af;">Status</td><td style="text-align:right;"><span style="background:#22c55e20;color:#22c55e;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">Approved</span></td></tr>
            </table>
          </div>
          <p style="margin:0;">Your balance has been updated. Happy trading! 🚀</p>
        `),
      };

    case "deposit_rejected":
      return {
        subject: `Deposit Rejected ❌ - $${data.amount}`,
        html: wrap("Deposit Rejected", `
          <p style="margin:0 0 16px;">Hello <strong style="color:#a78bfa;">${data.name || "Trader"}</strong>,</p>
          <p style="margin:0 0 16px;">Unfortunately, your deposit request has been <strong style="color:#ef4444;">rejected</strong>.</p>
          <div style="background:#12121a;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid #ef4444;">
            <p style="margin:0 0 8px;color:#9ca3af;font-size:13px;text-transform:uppercase;letter-spacing:1px;">Transaction Details</p>
            <table style="width:100%;color:#e2e2ef;font-size:14px;" cellpadding="4" cellspacing="0">
              <tr><td style="color:#9ca3af;">Amount</td><td style="text-align:right;font-weight:700;font-size:18px;">$${Number(data.amount).toFixed(2)}</td></tr>
              <tr><td style="color:#9ca3af;">Status</td><td style="text-align:right;"><span style="background:#ef444420;color:#ef4444;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">Rejected</span></td></tr>
              ${data.note ? `<tr><td style="color:#9ca3af;">Note</td><td style="text-align:right;">${data.note}</td></tr>` : ""}
            </table>
          </div>
          <p style="margin:0;">If you believe this was an error, please contact our support team.</p>
        `),
      };

    case "withdrawal_approved":
      return {
        subject: `Withdrawal Approved ✅ - $${data.amount}`,
        html: wrap("Withdrawal Approved!", `
          <p style="margin:0 0 16px;">Hello <strong style="color:#a78bfa;">${data.name || "Trader"}</strong>,</p>
          <p style="margin:0 0 16px;">Your withdrawal request has been <strong style="color:#22c55e;">approved</strong> and is being processed.</p>
          <div style="background:#12121a;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid #22c55e;">
            <p style="margin:0 0 8px;color:#9ca3af;font-size:13px;text-transform:uppercase;letter-spacing:1px;">Withdrawal Details</p>
            <table style="width:100%;color:#e2e2ef;font-size:14px;" cellpadding="4" cellspacing="0">
              <tr><td style="color:#9ca3af;">Amount</td><td style="text-align:right;font-weight:700;color:#22c55e;font-size:18px;">$${Number(data.amount).toFixed(2)}</td></tr>
              <tr><td style="color:#9ca3af;">Method</td><td style="text-align:right;">${data.method || "N/A"}</td></tr>
              <tr><td style="color:#9ca3af;">Status</td><td style="text-align:right;"><span style="background:#22c55e20;color:#22c55e;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">Approved</span></td></tr>
            </table>
          </div>
          <p style="margin:0;">The funds will be transferred to your account shortly.</p>
        `),
      };

    case "withdrawal_rejected":
      return {
        subject: `Withdrawal Rejected ❌ - $${data.amount}`,
        html: wrap("Withdrawal Rejected", `
          <p style="margin:0 0 16px;">Hello <strong style="color:#a78bfa;">${data.name || "Trader"}</strong>,</p>
          <p style="margin:0 0 16px;">Your withdrawal request has been <strong style="color:#ef4444;">rejected</strong>.</p>
          <div style="background:#12121a;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid #ef4444;">
            <p style="margin:0 0 8px;color:#9ca3af;font-size:13px;text-transform:uppercase;letter-spacing:1px;">Withdrawal Details</p>
            <table style="width:100%;color:#e2e2ef;font-size:14px;" cellpadding="4" cellspacing="0">
              <tr><td style="color:#9ca3af;">Amount</td><td style="text-align:right;font-weight:700;font-size:18px;">$${Number(data.amount).toFixed(2)}</td></tr>
              <tr><td style="color:#9ca3af;">Status</td><td style="text-align:right;"><span style="background:#ef444420;color:#ef4444;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">Rejected</span></td></tr>
              ${data.note ? `<tr><td style="color:#9ca3af;">Note</td><td style="text-align:right;">${data.note}</td></tr>` : ""}
            </table>
          </div>
          <p style="margin:0;">Your balance has been refunded. Contact support if you need assistance.</p>
        `),
      };

    default:
      return { subject: `Notification from ${siteName}`, html: wrap("Notification", `<p>${JSON.stringify(data)}</p>`) };
  }
}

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

    // Build template
    const templateData = {
      ...data,
      name: profile?.full_name || user.email?.split("@")[0],
      email: user.email,
      loginUrl: Deno.env.get("SITE_URL") || `${supabaseUrl.replace('.supabase.co', '.lovable.app')}`,
    };

    const { subject, html } = getEmailTemplate(type, templateData, branding);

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
