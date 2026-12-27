// AVIA CALCULATOR — pilot-login
// Browser flow:
// 1) supabase.auth.signInAnonymously()
// 2) POST this function with Authorization: Bearer <access_token>
//    and JSON { "first_name": "...", "last_name": "...", "phone": "..." }
//
// Required Supabase platform secrets (provided automatically):
// SUPABASE_URL
// SUPABASE_PUBLISHABLE_KEYS
// SUPABASE_SECRET_KEYS
//
// This function verifies an existing anonymous Auth session, then calls the
// private allowlist claim RPC using a server-only secret key.

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function selectKey(secretName: string, requiredPrefix: string): string {
  const raw = Deno.env.get(secretName);
  if (!raw) throw new Error(`Missing ${secretName}`);

  const parsed: unknown = JSON.parse(raw);

  if (typeof parsed === "string" && parsed.startsWith(requiredPrefix)) {
    return parsed;
  }

  if (parsed && typeof parsed === "object") {
    const values = Object.values(parsed as Record<string, unknown>);
    const match = values.find(
      (value): value is string =>
        typeof value === "string" && value.startsWith(requiredPrefix),
    );
    if (match) return match;
  }

  throw new Error(`No ${requiredPrefix} key found in ${secretName}`);
}

function reply(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return reply({ error: "Method not allowed" }, 405);
  }

  try {
    const projectUrl = Deno.env.get("SUPABASE_URL");
    if (!projectUrl) {
      console.error("SUPABASE_URL is not available");
      return reply({ error: "Server configuration error" }, 500);
    }

    const publishableKey = selectKey(
      "SUPABASE_PUBLISHABLE_KEYS",
      "sb_publishable_",
    );
    const secretKey = selectKey(
      "SUPABASE_SECRET_KEYS",
      "sb_secret_",
    );

    const authHeader = req.headers.get("Authorization") ?? "";
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!bearerMatch) {
      return reply({ error: "Сначала создайте анонимную сессию приложения." }, 401);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return reply({ error: "Некорректный JSON-запрос." }, 400);
    }

    if (!body || typeof body !== "object") {
      return reply({ error: "Некорректные данные." }, 400);
    }

    const input = body as Record<string, unknown>;
    const firstName = typeof input.first_name === "string"
      ? input.first_name.trim()
      : "";
    const lastName = typeof input.last_name === "string"
      ? input.last_name.trim()
      : "";
    // Normalize Russian mobile numbers to E.164. The login form shows a fixed +7 prefix,
    // while the pilot allowlist stores phone_e164 values such as +79135611666.
    const rawPhone = typeof input.phone === "string" ? input.phone.trim() : "";
    const phoneDigits = rawPhone.replace(/\D/g, "");
    let phone = "";
    if (phoneDigits.length === 11 && phoneDigits.startsWith("7")) {
      phone = `+${phoneDigits}`;
    } else if (phoneDigits.length === 11 && phoneDigits.startsWith("8")) {
      phone = `+7${phoneDigits.slice(1)}`;
    } else if (phoneDigits.length === 10) {
      phone = `+7${phoneDigits}`;
    }

    if (
      firstName.length < 1 || firstName.length > 80 ||
      lastName.length < 1 || lastName.length > 80 ||
      !/^\+7\d{10}$/.test(phone)
    ) {
      return reply({ error: "Введите имя, фамилию и корректный номер телефона с кодом +7." }, 400);
    }

    // Validate the user's access token with Supabase Auth.
    const authClient = createClient(projectUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: authError } =
      await authClient.auth.getUser(bearerMatch[1]);

    if (authError || !userData.user) {
      return reply({ error: "Сессия недействительна. Повторите вход." }, 401);
    }

    // Only this server-side client receives the secret key.
    const adminClient = createClient(projectUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error: rpcError } = await adminClient.rpc(
      "claim_pilot_profile",
      {
        p_first_name: firstName,
        p_last_name: lastName,
        p_phone: phone,
        p_auth_user_id: userData.user.id,
      },
    );

    if (rpcError) {
      console.error("claim_pilot_profile error:", rpcError.message);
      return reply({ error: "Не удалось выполнить проверку. Попробуйте позже." }, 500);
    }

    if (!data || data.success !== true) {
      return reply({
        error: "Данные не подтверждены. Проверьте ФИО и телефон или обратитесь к администратору.",
      }, 403);
    }

    return reply({
      success: true,
      profile: {
        id: data.profile_id,
        display_name: data.display_name,
      },
    });
  } catch (error) {
    console.error(
      "pilot-login internal error:",
      error instanceof Error ? error.message : "unknown",
    );
    return reply({ error: "Внутренняя ошибка сервера." }, 500);
  }
});
