// AVIA CALCULATOR — pilot-pin-auth
// Handles first-time 4-digit PIN enrollment and PIN login across multiple devices.
// This endpoint deliberately uses verify_jwt = false: login has no session yet.
// Enrollment requests are manually validated against the existing anonymous session.

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const encoder = new TextEncoder();
const PBKDF2_ITERATIONS = 310_000;

function reply(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function selectKey(secretName: string, requiredPrefix: string): string {
  const raw = Deno.env.get(secretName);
  if (!raw) throw new Error(`Missing ${secretName}`);
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { parsed = raw; }
  if (typeof parsed === "string" && parsed.startsWith(requiredPrefix)) return parsed;
  if (parsed && typeof parsed === "object") {
    const match = Object.values(parsed as Record<string, unknown>).find(
      (value): value is string => typeof value === "string" && value.startsWith(requiredPrefix),
    );
    if (match) return match;
  }
  throw new Error(`No ${requiredPrefix} key found in ${secretName}`);
}

function normalizePhone(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("7")) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith("8")) return `+7${digits.slice(1)}`;
  if (digits.length === 10) return `+7${digits}`;
  return "";
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(value: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})+$/i.test(value)) throw new Error("Invalid stored PIN hash format");
  const out = new Uint8Array(value.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function randomHex(bytes = 16): string {
  const value = new Uint8Array(bytes);
  crypto.getRandomValues(value);
  return hex(value);
}

function randomPassword(): string {
  // The actual Auth password is random and never shown to or stored in the browser.
  return randomHex(48) + "Aa9!";
}

async function hashPin(pin: string, saltHex: string, pepper: string): Promise<string> {
  const material = await crypto.subtle.importKey(
    "raw", encoder.encode(`${pin}:${pepper}`), "PBKDF2", false, ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: fromHex(saltHex),
    iterations: PBKDF2_ITERATIONS,
    hash: "SHA-256",
  }, material, 256);
  return hex(new Uint8Array(bits));
}

function constantTimeHexEqual(a: string, b: string): boolean {
  let left: Uint8Array;
  let right: Uint8Array;
  try { left = fromHex(a); right = fromHex(b); } catch { return false; }
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

function syntheticEmail(pilotId: string): string {
  return `pilot-${pilotId.replaceAll("-", "").toLowerCase()}@avia-calculator.example.com`;
}

async function issueMagicLink(admin: any, email: string) {
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const tokenHash = data?.properties?.hashed_token;
  if (!tokenHash) throw new Error("Supabase did not return a magic-link token hash");
  return tokenHash as string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  try {
    const projectUrl = Deno.env.get("SUPABASE_URL");
    const pepper = Deno.env.get("AVIA_PIN_PEPPER");
    if (!projectUrl || !pepper || pepper.length < 32) {
      console.error("Missing SUPABASE_URL or AVIA_PIN_PEPPER (minimum 32 characters)");
      return reply({ error: "Сервер авторизации ещё не настроен. Обратитесь к администратору." }, 500);
    }

    const publishableKey = selectKey("SUPABASE_PUBLISHABLE_KEYS", "sb_publishable_");
    const secretKey = selectKey("SUPABASE_SECRET_KEYS", "sb_secret_");
    const admin = createClient(projectUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    let body: unknown;
    try { body = await req.json(); } catch { return reply({ error: "Некорректный запрос." }, 400); }
    if (!body || typeof body !== "object") return reply({ error: "Некорректные данные." }, 400);
    const input = body as Record<string, unknown>;
    const action = String(input.action ?? "");
    const phone = normalizePhone(input.phone);
    const pin = typeof input.pin === "string" ? input.pin : "";

    if (!phone || !/^\+7\d{10}$/.test(phone)) {
      return reply({ error: "Введите полный номер телефона с кодом +7." }, 400);
    }
    if (!/^\d{4}$/.test(pin)) {
      return reply({ error: "PIN должен состоять ровно из 4 цифр." }, 400);
    }

    if (action === "enroll") {
      const firstName = typeof input.first_name === "string" ? input.first_name.trim() : "";
      const lastName = typeof input.last_name === "string" ? input.last_name.trim() : "";
      const confirmPin = typeof input.pin_confirm === "string" ? input.pin_confirm : "";
      if (!firstName || firstName.length > 80 || !lastName || lastName.length > 80) {
        return reply({ error: "Введите имя и фамилию пилота." }, 400);
      }
      if (pin !== confirmPin) return reply({ error: "PIN-коды не совпадают." }, 400);

      const authHeader = req.headers.get("Authorization") ?? "";
      const bearer = authHeader.match(/^Bearer\s+(.+)$/i)?.[1];
      if (!bearer) return reply({ error: "Для первого создания PIN нужен прежний вход на этом устройстве." }, 401);

      const authClient = createClient(projectUrl, publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: userData, error: userError } = await authClient.auth.getUser(bearer);
      const legacyUser = userData?.user;
      if (userError || !legacyUser) return reply({ error: "Старая сессия недействительна. Выполните проверку пилота на прежнем устройстве." }, 401);
      if (!legacyUser.is_anonymous) {
        return reply({ error: "Этот профиль уже использует постоянную учётную запись. Воспользуйтесь режимом «У меня есть PIN»." }, 409);
      }

      const { data: context, error: contextError } = await admin.rpc("pilot_pin_enrollment_context", {
        p_first_name: firstName,
        p_last_name: lastName,
        p_phone: phone,
        p_auth_user_id: legacyUser.id,
      });
      if (contextError) {
        console.error("pilot_pin_enrollment_context error:", contextError.message);
        return reply({ error: "Не удалось проверить старую привязку пилота. Проверьте SQL-настройку PIN." }, 500);
      }
      if (!context?.success) {
        const reason = context?.reason;
        if (reason === "pin_already_set") return reply({ error: "Для этого профиля PIN уже создан. Выберите «У меня есть PIN»." }, 409);
        if (reason === "legacy_binding_mismatch") return reply({ error: "Этот браузер не содержит исходную привязку профиля. Создайте PIN на устройстве, где пилот уже был авторизован." }, 403);
        return reply({ error: "Профиль не найден или данные не совпадают. Проверьте ФИО и телефон." }, 403);
      }

      const email = syntheticEmail(String(context.pilot_id));
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password: randomPassword(),
        email_confirm: true,
        user_metadata: {
          avia_pilot_id: context.pilot_id,
          avia_display_name: context.display_name,
          auth_method: "avia_pin4",
        },
      });
      if (createError || !created?.user?.id) {
        console.error("pilot PIN Auth user creation failed:", createError?.message ?? "no user returned");
        return reply({ error: "Не удалось создать защищённую учётную запись. Повторите попытку или обратитесь к администратору." }, 500);
      }

      const newAuthUserId = created.user.id;
      const salt = randomHex(16);
      const pinHash = await hashPin(pin, salt, pepper);
      const { data: commit, error: commitError } = await admin.rpc("pilot_pin_enroll_commit", {
        p_pilot_id: context.pilot_id,
        p_old_auth_user_id: legacyUser.id,
        p_new_auth_user_id: newAuthUserId,
        p_pin_salt: salt,
        p_pin_hash: pinHash,
      });
      if (commitError || !commit?.success) {
        await admin.auth.admin.deleteUser(newAuthUserId).catch(() => undefined);
        console.error("pilot_pin_enroll_commit failed:", commitError?.message ?? commit?.reason ?? "unknown");
        return reply({ error: "Не удалось сохранить PIN и перенести привязку. Старая привязка сохранена; повторите попытку или обратитесь к администратору." }, 409);
      }

      try {
        const tokenHash = await issueMagicLink(admin, email);
        return reply({
          success: true,
          token_hash: tokenHash,
          verification_type: "magiclink",
          auth_user_id: newAuthUserId,
          profile: { id: context.profile_id, display_name: context.display_name },
        });
      } catch (linkError) {
        console.error("PIN enrolled but magic link generation failed:", linkError instanceof Error ? linkError.message : "unknown");
        return reply({ error: "PIN создан, но не удалось завершить вход. Переключитесь на «У меня есть PIN» и войдите с новым PIN." }, 500);
      }
    }

    if (action === "login") {
      const { data: locked, error: lockError } = await admin.rpc("pilot_pin_is_locked", { p_phone: phone });
      if (lockError) {
        console.error("pilot_pin_is_locked error:", lockError.message);
        return reply({ error: "Не удалось проверить ограничение попыток. Попробуйте позже." }, 500);
      }
      if (locked === true) return reply({ error: "Слишком много неверных попыток. Попробуйте позже." }, 429);

      const { data: context, error: contextError } = await admin.rpc("pilot_pin_login_context", { p_phone: phone });
      if (contextError) {
        console.error("pilot_pin_login_context error:", contextError.message);
        return reply({ error: "Не удалось проверить профиль. Обратитесь к администратору." }, 500);
      }
      if (!context?.success) {
        await admin.rpc("pilot_pin_record_attempt", { p_phone: phone, p_success: false });
        return reply({ error: "Неверный номер телефона или PIN." }, 401);
      }

      const calculatedHash = await hashPin(pin, String(context.pin_salt), pepper);
      if (!constantTimeHexEqual(calculatedHash, String(context.pin_hash))) {
        const { data: attempt } = await admin.rpc("pilot_pin_record_attempt", { p_phone: phone, p_success: false });
        const lockedUntil = attempt?.locked_until;
        return reply({
          error: lockedUntil
            ? "PIN введён неверно. Вход временно заблокирован из-за большого числа попыток."
            : "Неверный номер телефона или PIN.",
        }, 401);
      }

      await admin.rpc("pilot_pin_record_attempt", { p_phone: phone, p_success: true });
      await admin.rpc("pilot_pin_touch", { p_pilot_id: context.pilot_id });
      const email = syntheticEmail(String(context.pilot_id));
      try {
        const tokenHash = await issueMagicLink(admin, email);
        return reply({
          success: true,
          token_hash: tokenHash,
          verification_type: "magiclink",
          auth_user_id: context.auth_user_id,
          profile: { id: context.profile_id, display_name: context.display_name },
        });
      } catch (linkError) {
        console.error("PIN login magic link failed:", linkError instanceof Error ? linkError.message : "unknown");
        return reply({ error: "PIN подтверждён, но Supabase не смог создать сессию. Повторите вход." }, 500);
      }
    }

    return reply({ error: "Неизвестный режим входа." }, 400);
  } catch (error) {
    console.error("pilot-pin-auth error:", error instanceof Error ? error.message : "unknown");
    return reply({ error: "Внутренняя ошибка авторизации. Попробуйте позже." }, 500);
  }
});
