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

    // Verify admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Unauthorized");

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) throw new Error("Unauthorized");

    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) throw new Error("Admin access required");

    const { to, subject, html } = await req.json();
    if (!to || !subject || !html) throw new Error("Missing required fields: to, subject, html");

    // Get SMTP settings
    const { data: settingsRow, error: settingsError } = await supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "email_smtp_settings")
      .maybeSingle();

    if (settingsError || !settingsRow) throw new Error("Email settings not configured. Please save SMTP settings first.");

    const smtp = settingsRow.value as unknown as SmtpSettings;
    if (!smtp.host || !smtp.username || !smtp.password) {
      throw new Error("Incomplete SMTP configuration. Please fill in Host, Username and Password.");
    }

    // Validate host is not an email address
    if (smtp.host.includes("@")) {
      throw new Error(`Invalid SMTP Host: "${smtp.host}" looks like an email address. Please enter the SMTP server hostname (e.g., smtp.example.com)`);
    }

    console.log(`Connecting to SMTP: ${smtp.host}:${smtp.port} (${smtp.encryption})`);

    // Try DNS resolution first with a timeout to give a clear error
    try {
      const dnsCheck = await Promise.race([
        Deno.resolveDns(smtp.host, "A"),
        new Promise((_, reject) => setTimeout(() => reject(new Error("DNS_TIMEOUT")), 5000))
      ]);
    } catch (dnsError: any) {
      if (dnsError.message === "DNS_TIMEOUT") {
        throw new Error(`SMTP Host "${smtp.host}" DNS lookup timed out. Please verify the hostname is correct.`);
      }
      throw new Error(`SMTP Host "${smtp.host}" could not be found (DNS lookup failed). Please check the hostname in your email provider's settings panel.`);
    }

    // Dynamic import with timeout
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
      to,
      subject,
      content: "auto",
      html,
    });

    await client.close();

    console.log(`Email sent successfully to ${to}`);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Send email error:", error.message || error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
