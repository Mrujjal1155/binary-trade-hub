import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

interface SmtpSettings {
  method: string;
  host: string;
  port: string;
  encryption: string;
  username: string;
  password: string;
  from_name: string;
  from_email: string;
}

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Unauthorized");

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) throw new Error("Unauthorized");

    const { action, email, otp_code } = await req.json();

    if (action === "send") {
      // Generate 6-digit OTP
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 min

      // Delete old OTPs for this user
      await supabase
        .from("email_verification_otps")
        .delete()
        .eq("user_id", user.id);

      // Insert new OTP
      const { error: insertError } = await supabase
        .from("email_verification_otps")
        .insert({
          user_id: user.id,
          email: email || user.email,
          otp_code: otp,
          expires_at: expiresAt,
        });

      if (insertError) throw new Error("Failed to create OTP");

      // Get SMTP settings
      const { data: settingsRow } = await supabase
        .from("platform_settings")
        .select("value")
        .eq("key", "email_smtp_settings")
        .maybeSingle();

      if (!settingsRow) throw new Error("Email settings not configured");

      const smtp = settingsRow.value as unknown as SmtpSettings;
      if (!smtp.host || !smtp.username || !smtp.password) {
        throw new Error("Incomplete SMTP configuration");
      }

      // Get branding
      const { data: brandingRow } = await supabase
        .from("platform_settings")
        .select("value")
        .eq("key", "branding")
        .maybeSingle();

      const branding = brandingRow?.value as any || {};
      const siteName = branding?.site_name || "Trading Platform";

      // Get logo URL from branding storage
      let logoUrl = "";
      if (branding?.logo_url || branding?.logoUrl) {
        const rawUrl = branding?.logoUrl || branding?.logo_url;
        logoUrl = rawUrl.startsWith("http") 
          ? rawUrl 
          : `${supabaseUrl}/storage/v1/object/public/branding/${rawUrl}`;
      }

      // Build clean white-themed OTP email
      const year = new Date().getFullYear();
      const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

      const logoHtml = logoUrl
        ? `<table cellpadding="0" cellspacing="0"><tr>`
          + `<td style="vertical-align:middle;padding-right:10px;">`
          + `<img src="${logoUrl}" alt="${siteName}" width="40" height="40"`
          + ` style="width:40px;height:40px;border-radius:10px;`
          + `object-fit:contain;display:block;border:0;" />`
          + `</td><td style="vertical-align:middle;">`
          + `<span class="logo-name" style="color:#1a1a2e;`
          + `font-size:20px;font-weight:800;`
          + `letter-spacing:-0.4px;">${siteName}</span>`
          + `</td></tr></table>`
        : `<span class="logo-name" style="color:#1a1a2e;`
          + `font-size:22px;font-weight:800;`
          + `letter-spacing:-0.5px;">${siteName}</span>`;

      const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>Email Verification</title>
<style type="text/css">
:root{color-scheme:light only;}
[data-ogsc] body,[data-ogsb] body{background:#f4f6f9 !important;color:#1a1a2e !important}
[data-ogsc] .email-card,[data-ogsb] .email-card{background:#ffffff !important}
[data-ogsc] .body-text,[data-ogsb] .body-text{color:#64748b !important}
[data-ogsc] .otp-code,[data-ogsb] .otp-code{color:#4f46e5 !important}
@media (prefers-color-scheme:dark){
body,table,td,div,p,span,h1{background-color:#f4f6f9 !important}
.email-card,.email-card td{background-color:#ffffff !important}
.body-text{color:#64748b !important}
.heading-text{color:#1a1a2e !important}
.otp-code{color:#4f46e5 !important}
.otp-box-td{background-color:#f8fafc !important}
.footer-text{color:#94a3b8 !important}
.sec-tip-box{background-color:#fefce8 !important}
.sec-tip-text{color:#854d0e !important}
}
@media only screen and (max-width:620px){
.outer-pad{padding:20px 8px !important}
.card-pad{padding-left:20px !important;padding-right:20px !important}
.otp-code{font-size:28px !important;letter-spacing:6px !important}
.otp-box{padding:16px 24px !important}
.card-heading{font-size:20px !important}
.card-body{font-size:13px !important}
.sec-tip{padding:12px 14px !important}
.logo-name{font-size:17px !important}
}
</style>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;color:#1a1a2e;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;">

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f4f6f9;">
<tr><td align="center" class="outer-pad" style="padding:48px 16px;">
<table width="100%" style="max-width:560px;" cellpadding="0" cellspacing="0" role="presentation">

<!-- Header -->
<tr><td style="padding:0 0 28px;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td style="padding:16px 0;">${logoHtml}</td>
<td style="text-align:right;padding:16px 0;">
<span class="footer-text" style="color:#8c94a3;font-size:11px;font-weight:500;letter-spacing:0.3px;text-transform:uppercase;">${dateStr}</span>
</td>
</tr></table>
</td></tr>

<!-- Main Card -->
<tr><td class="email-card" style="background-color:#ffffff;border-radius:16px;border:1px solid #e5e7ec;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation">

<!-- Top Accent -->
<tr><td style="height:4px;background:linear-gradient(90deg,#4f46e5 0%,#7c3aed 50%,#4f46e5 100%);"></td></tr>

<!-- Lock Icon -->
<tr><td class="card-pad" style="padding:36px 40px 0;text-align:center;">
<table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto;">
<tr><td align="center" valign="middle" style="width:56px;height:56px;border-radius:28px;background-color:#eef2ff;border:2px solid #c7d2fe;text-align:center;font-size:26px;line-height:56px;">
&#128274;
</td></tr></table>
</td></tr>

<!-- Heading -->
<tr><td class="card-pad" style="padding:20px 40px 0;text-align:center;">
<h1 class="card-heading heading-text" style="margin:0;color:#1a1a2e;font-size:24px;font-weight:800;line-height:1.35;">Email Verification Code</h1>
</td></tr>

<!-- Subtitle -->
<tr><td class="card-pad card-body body-text" style="padding:12px 40px 0;color:#64748b;font-size:14px;line-height:1.7;text-align:center;">
Enter the code below to verify your email address.
</td></tr>

<!-- OTP Code Box -->
<tr><td class="card-pad" style="padding:24px 40px 0;text-align:center;">
<table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 auto;">
<tr><td class="otp-box otp-box-td" style="background-color:#f8fafc;border:2px solid #e2e8f0;border-radius:12px;padding:20px 40px;">
<span class="otp-code" style="font-size:36px;font-weight:900;letter-spacing:10px;color:#4f46e5;font-family:'Courier New',monospace;">${otp}</span>
</td></tr>
</table>
</td></tr>

<!-- Expiry Note -->
<tr><td class="card-pad body-text" style="padding:16px 40px 36px;text-align:center;color:#94a3b8;font-size:13px;">
This code expires in <strong style="color:#1e293b;">10 minutes</strong>
</td></tr>

<!-- Divider -->
<tr><td class="card-pad" style="padding:0 40px;">
<div style="height:1px;background-color:#e5e7ec;"></div>
</td></tr>

<!-- Security Notice -->
<tr><td class="card-pad" style="padding:20px 40px 28px;">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" class="sec-tip-box" style="background-color:#fefce8;border-radius:10px;border:1px solid #fef08a;">
<tr><td class="sec-tip" style="padding:14px 18px;">
<table cellpadding="0" cellspacing="0" role="presentation"><tr>
<td style="vertical-align:top;padding-right:10px;padding-top:2px;">
<div style="width:20px;height:20px;background-color:#facc15;border-radius:50%;text-align:center;line-height:20px;font-size:11px;font-weight:900;color:#422006;">!</div>
</td>
<td class="sec-tip-text" style="color:#854d0e;font-size:12px;line-height:1.6;">
<strong style="color:#713f12;">Security Tip:</strong> Never share this code with anyone. ${siteName} will never ask for your verification code via phone or chat.
</td></tr></table>
</td></tr></table>
</td></tr>

</table>
</td></tr>

<!-- Footer -->
<tr><td style="padding:28px 0 8px;text-align:center;">
<p class="footer-text" style="margin:0;color:#94a3b8;font-size:11px;line-height:1.7;">&copy; ${year} ${siteName}. All rights reserved.</p>
<p class="footer-text" style="margin:6px 0 0;color:#cbd5e1;font-size:10px;">If you didn't request this, please ignore this email.</p>
</td></tr>

</table>
</td></tr></table>
</body></html>`;
      // DNS check
      try {
        await Promise.race([
          Deno.resolveDns(smtp.host, "A"),
          new Promise((_, reject) => setTimeout(() => reject(new Error("DNS_TIMEOUT")), 5000))
        ]);
      } catch (dnsError: any) {
        throw new Error(`SMTP Host "${smtp.host}" could not be reached`);
      }

      const { SMTPClient } = await import("https://deno.land/x/denomailer@1.6.0/mod.ts");

      const client = new SMTPClient({
        connection: {
          hostname: smtp.host,
          port: parseInt(smtp.port || "465"),
          tls: smtp.encryption === "ssl",
          auth: { username: smtp.username, password: smtp.password },
        },
      });

      await client.send({
        from: smtp.from_email ? `${smtp.from_name || ""} <${smtp.from_email}>` : smtp.username,
        to: email || user.email,
        subject: `${siteName} - Email Verification Code`,
        content: "auto",
        html,
      });

      await client.close();

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "verify") {
      if (!otp_code) throw new Error("OTP code required");

      const trimmedCode = String(otp_code).trim();
      console.log(`Verifying OTP for user ${user.id}, code: ${trimmedCode}`);

      // Find valid OTP - use separate queries for better debugging
      const { data: allOtps, error: otpError } = await supabase
        .from("email_verification_otps")
        .select("*")
        .eq("user_id", user.id)
        .eq("used", false)
        .order("created_at", { ascending: false })
        .limit(1);

      if (otpError) {
        console.error("OTP query error:", otpError);
        throw new Error("Failed to verify code");
      }

      if (!allOtps || allOtps.length === 0) {
        throw new Error("No verification code found. Please request a new one.");
      }

      const otpRow = allOtps[0];
      console.log(`Found OTP: ${otpRow.otp_code}, expires: ${otpRow.expires_at}, now: ${new Date().toISOString()}`);

      // Check code match
      if (otpRow.otp_code !== trimmedCode) {
        throw new Error("Incorrect verification code. Please check and try again.");
      }

      // Check expiry
      if (new Date(otpRow.expires_at) < new Date()) {
        throw new Error("Verification code has expired. Please request a new one.");
      }

      // Mark OTP as used
      await supabase
        .from("email_verification_otps")
        .update({ used: true })
        .eq("id", otpRow.id);

      // Update profile email_verified
      await supabase
        .from("profiles")
        .update({ email_verified: true })
        .eq("id", user.id);

      return new Response(JSON.stringify({ success: true, verified: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else {
      throw new Error("Invalid action. Use 'send' or 'verify'");
    }

  } catch (error: any) {
    console.error("Email OTP error:", error.message || error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
