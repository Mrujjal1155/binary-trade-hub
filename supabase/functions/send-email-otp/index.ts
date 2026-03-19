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

      // Build Binance-style email HTML
      const year = new Date().getFullYear();
      const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

      const logoHtml = logoUrl
        ? `<table cellpadding="0" cellspacing="0"><tr>`
          + `<td style="vertical-align:middle;padding-right:12px;">`
          + `<img src="${logoUrl}" alt="${siteName}" width="44" height="44" style="width:44px;height:44px;border-radius:12px;object-fit:contain;display:block;border:0;" />`
          + `</td><td style="vertical-align:middle;">`
          + `<span style="color:#FFFFFF;font-size:20px;font-weight:800;letter-spacing:-0.4px;">${siteName}</span>`
          + `</td></tr></table>`
        : `<span style="color:#FCD535;font-size:22px;font-weight:800;letter-spacing:-0.5px;">${siteName}</span>`;

      const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Email Verification</title></head>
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

<!-- Lock Icon -->
<tr><td style="padding:40px 40px 0;text-align:center;">
<div style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#FCD53522,#F0B90B11);border:2px solid #FCD53533;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;">
<div style="width:56px;height:56px;line-height:56px;text-align:center;font-size:28px;color:#FCD535;">&#128274;</div>
</div>
</td></tr>

<!-- Heading -->
<tr><td style="padding:8px 40px 0;text-align:center;">
<h1 style="margin:0;color:#f0f1f3;font-size:24px;font-weight:800;line-height:1.35;letter-spacing:-0.3px;">Email Verification Code</h1>
</td></tr>

<!-- Divider -->
<tr><td style="padding:16px 40px 0;">
<div style="height:1px;background:linear-gradient(90deg,transparent,#1f2330,transparent);"></div>
</td></tr>

<!-- Body -->
<tr><td style="padding:20px 40px 0;color:#a0a6b4;font-size:14px;line-height:1.85;text-align:center;">
Your verification code is:
</td></tr>

<!-- OTP Code Box -->
<tr><td style="padding:20px 40px 0;text-align:center;">
<table cellpadding="0" cellspacing="0" style="margin:0 auto;">
<tr><td style="background:#0b0d13;border:2px solid #FCD53544;border-radius:12px;padding:20px 40px;">
<span style="font-size:36px;font-weight:900;letter-spacing:10px;color:#FCD535;font-family:'Courier New',monospace;">${otp}</span>
</td></tr>
</table>
</td></tr>

<!-- Expiry Note -->
<tr><td style="padding:16px 40px 36px;text-align:center;color:#6b7080;font-size:13px;">
This code expires in <strong style="color:#f0f1f3;">10 minutes</strong>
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
<strong style="color:#c8cbd2;">Security Tip:</strong> Never share this code with anyone. ${siteName} will never ask for your verification code via phone or chat.
</td>
</tr></table>
</td></tr></table>
</td></tr>

</table>
</td></tr>

<!-- Footer -->
<tr><td style="padding:32px 0 8px;text-align:center;">
<div style="height:1px;background:linear-gradient(90deg,transparent,#1a1d28,transparent);margin-bottom:24px;"></div>
<p style="margin:0;color:#3a3f4d;font-size:11px;line-height:1.7;">&copy; ${year} ${siteName}. All rights reserved.</p>
<p style="margin:6px 0 0;color:#2a2e3a;font-size:10px;">If you didn't request this, please ignore this email.</p>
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
