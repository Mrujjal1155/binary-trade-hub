// Telegram Mini App authentication.
// Verifies tg.initData with HMAC-SHA256, then upserts a Supabase user and
// returns a magiclink token_hash the client can exchange for a session.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": [
    "authorization",
    "x-client-info",
    "apikey",
    "content-type",
    "x-supabase-api-version",
    "x-supabase-client-platform",
    "x-supabase-client-platform-version",
    "x-supabase-client-runtime",
    "x-supabase-client-runtime-version",
    "x-region",
  ].join(", "),
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const enc = new TextEncoder();

async function hmacSha256(keyBytes: Uint8Array, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return new Uint8Array(sig);
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyInitData(initData: string, botToken: string): Promise<Record<string, string> | null> {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");

  const pairs: string[] = [];
  for (const [k, v] of params.entries()) pairs.push(`${k}=${v}`);
  pairs.sort();
  const dataCheckString = pairs.join("\n");

  const secretKey = await hmacSha256(enc.encode("WebAppData"), botToken);
  const computed = await hmacSha256(secretKey, dataCheckString);
  if (toHex(computed) !== hash) return null;

  // Reject stale initData (older than 24h)
  const authDate = Number(params.get("auth_date") ?? "0");
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;

  return Object.fromEntries(params.entries());
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!botToken || !supabaseUrl || !serviceKey) {
      return json({ error: "Server not configured" }, 500);
    }

    const { initData } = await req.json().catch(() => ({}));
    if (typeof initData !== "string" || !initData) {
      return json({ error: "initData required" }, 400);
    }

    const verified = await verifyInitData(initData, botToken);
    if (!verified) return json({ error: "Invalid Telegram signature" }, 401);

    const tgUserRaw = verified.user;
    if (!tgUserRaw) return json({ error: "No user in initData" }, 400);
    const tgUser = JSON.parse(tgUserRaw) as {
      id: number;
      username?: string;
      first_name?: string;
      last_name?: string;
      language_code?: string;
      photo_url?: string;
      is_premium?: boolean;
    };

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Find existing mapping
    const { data: mapping } = await admin
      .from("telegram_users")
      .select("user_id")
      .eq("telegram_id", tgUser.id)
      .maybeSingle();

    let userId = mapping?.user_id as string | undefined;
    // Stable synthetic email so we can use generateLink to mint a session.
    const email = `tg_${tgUser.id}@telegram.bitoria.net`;

    if (!userId) {
      // Create new auth user
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: {
          telegram_id: tgUser.id,
          telegram_username: tgUser.username,
          full_name: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" "),
          avatar_url: tgUser.photo_url,
          provider: "telegram",
        },
      });
      if (createErr || !created.user) {
        return json({ error: createErr?.message ?? "Failed to create user" }, 500);
      }
      userId = created.user.id;

      // Upsert profile row if profiles table exists
      await admin.from("profiles").upsert({
        id: userId,
        full_name: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ") || null,
        avatar_url: tgUser.photo_url ?? null,
      }, { onConflict: "id" });

      // Ensure wallet row
      await admin.from("wallets").upsert({ user_id: userId }, { onConflict: "user_id" });

      // Save telegram mapping
      await admin.from("telegram_users").insert({
        user_id: userId,
        telegram_id: tgUser.id,
        username: tgUser.username ?? null,
        first_name: tgUser.first_name ?? null,
        last_name: tgUser.last_name ?? null,
        language_code: tgUser.language_code ?? null,
        photo_url: tgUser.photo_url ?? null,
        is_premium: tgUser.is_premium ?? false,
      });
    } else {
      // Refresh latest telegram fields
      await admin.from("telegram_users").update({
        username: tgUser.username ?? null,
        first_name: tgUser.first_name ?? null,
        last_name: tgUser.last_name ?? null,
        language_code: tgUser.language_code ?? null,
        photo_url: tgUser.photo_url ?? null,
        is_premium: tgUser.is_premium ?? false,
      }).eq("telegram_id", tgUser.id);
    }

    // Mint a one-time magiclink token the client can exchange for a session.
    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });
    if (linkErr || !linkData?.properties?.hashed_token) {
      return json({ error: linkErr?.message ?? "Failed to mint session" }, 500);
    }

    const { data: sessionData, error: sessionErr } = await admin.auth.verifyOtp({
      type: "magiclink",
      token_hash: linkData.properties.hashed_token,
    });

    if (!sessionErr && sessionData.session?.access_token && sessionData.session?.refresh_token) {
      return json({
        email,
        access_token: sessionData.session.access_token,
        refresh_token: sessionData.session.refresh_token,
        expires_at: sessionData.session.expires_at,
        telegram_user: tgUser,
      });
    }

    return json({
      email,
      token_hash: linkData.properties.hashed_token,
      telegram_user: tgUser,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
