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

      // Build email HTML - keep lines short to avoid quoted-printable =20 artifacts
      const parts: string[] = [];
      parts.push('<div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;');
      parts.push('background:linear-gradient(135deg,#0f172a,#1e293b);border-radius:16px;overflow:hidden;">');
      parts.push('<div style="padding:32px;text-align:center;">');
      
      if (logoUrl) {
        parts.push('<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 12px;">');
        parts.push('<tr>');
        parts.push('<td style="vertical-align:middle;padding-right:12px;">');
        parts.push(`<img src="${logoUrl}" alt="${siteName}" width="48" height="48" style="display:block;border-radius:8px;" />`);
        parts.push('</td>');
        parts.push('<td style="vertical-align:middle;">');
        parts.push(`<h2 style="color:#22d3ee;margin:0;font-size:22px;white-space:nowrap;">${siteName}</h2>`);
        parts.push('</td></tr></table>');
      } else {
        parts.push(`<h2 style="color:#22d3ee;margin:0 0 8px;font-size:22px;">${siteName}</h2>`);
      }
      
      parts.push('<p style="color:#94a3b8;margin:8px 0 0;font-size:14px;">Email Verification</p>');
      parts.push('</div>');
      parts.push('<div style="background:rgba(30,41,59,0.8);padding:32px;text-align:center;">');
      parts.push('<p style="color:#e2e8f0;font-size:15px;margin:0 0 24px;">Your verification code is:</p>');
      parts.push('<div style="background:rgba(0,0,0,0.3);border:1px solid rgba(34,211,238,0.3);');
      parts.push('border-radius:12px;padding:20px;display:inline-block;">');
      parts.push(`<span style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#22d3ee;font-family:monospace;">${otp}</span>`);
      parts.push('</div>');
      parts.push('<p style="color:#94a3b8;font-size:13px;margin:24px 0 0;">');
      parts.push('This code expires in <strong style="color:#e2e8f0;">10 minutes</strong></p>');
      parts.push('</div>');
      parts.push('<div style="padding:20px;text-align:center;">');
      parts.push('<p style="color:#64748b;font-size:12px;margin:0;">');
      parts.push('If you didn\'t request this, please ignore this email.</p>');
      parts.push('</div></div>');

      const html = parts.join('\n');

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
