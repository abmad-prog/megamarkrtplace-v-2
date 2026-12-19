import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

// Same check as requireSupabaseAuth, but it also reads the VITE_ variables that
// the deployed worker always has.
const requireUser = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const url: string | undefined =
    process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
  const key: string | undefined =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url === undefined || key === undefined) {
    throw new Error("Phone verification is unavailable");
  }

  const request = getRequest();
  const authHeader = request?.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    throw new Error("Unauthorized");
  }
  const token = authHeader.slice("Bearer ".length);
  if (token.split(".").length !== 3) {
    throw new Error("Unauthorized");
  }

  const supabase = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error !== null || userId === undefined) {
    throw new Error("Unauthorized");
  }

  return next({ context: { supabase, userId } });
});

const RESEND_SECONDS = 60;

const phoneSchema = z.object({
  phone: z.string().trim().min(6).max(30),
});

const otpResponseSchema = z.object({
  ok: z.boolean().optional(),
  code: z.string().optional(),
  error: z.string().optional(),
  retry_after: z.number().optional(),
});

const verifySchema = z.object({
  phone: z.string().trim().min(6).max(30),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/u),
});

// Accepts 0550123456, +213550123456 or 00213550123456 and returns +2135XXXXXXXX.
export function normalizeAlgerianMobile(input: string): string | null {
  const cleaned = input.replaceAll(/[\s().-]/gu, "");
  let local = cleaned;
  if (local.startsWith("+213")) {
    local = local.slice(4);
  } else if (local.startsWith("00213")) {
    local = local.slice(5);
  } else if (local.startsWith("0")) {
    local = local.slice(1);
  }
  if (!/^[5-7]\d{8}$/u.test(local)) {
    return null;
  }
  return `+213${local}`;
}

interface SendOtpResult {
  ok: boolean;
  phone: string;
  /** True when no SMS gateway key is set and the code is returned for testing. */
  devMode: boolean;
  devCode: string | null;
  retryAfterSeconds: number;
  error: "invalid_phone" | "rate_limited" | "server_error" | null;
}

interface VerifyOtpResult {
  ok: boolean;
  error: "invalid_phone" | "invalid_code" | "expired" | "too_many_attempts" | "server_error" | null;
}

async function sendSms(phone: string, code: string): Promise<boolean> {
  const url = process.env["SMS_GATEWAY_URL"];
  const key = process.env["SMS_GATEWAY_API_KEY"];
  const sender = process.env["SMS_GATEWAY_SENDER"] ?? "MEGA";
  if (url === undefined || key === undefined) {
    return false;
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        to: phone,
        from: sender,
        message: `MEGA Marketplace: ${code} هو رمز تأكيد رقم هاتفك. صالح 5 دقائق.`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export const sendPhoneOtp = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: { phone: string }) => phoneSchema.parse(input))
  .handler(async ({ context, data }): Promise<SendOtpResult> => {
    const phone = normalizeAlgerianMobile(data.phone);
    if (phone === null) {
      return {
        ok: false,
        phone: data.phone,
        devMode: false,
        devCode: null,
        retryAfterSeconds: RESEND_SECONDS,
        error: "invalid_phone",
      };
    }

    // The OTP table is locked by RLS; this function runs on the server only.
    const { data: rpcData, error } = await context.supabase.rpc("request_phone_otp", {
      _phone: phone,
    });
    if (error !== null) {
      return {
        ok: false,
        phone,
        devMode: false,
        devCode: null,
        retryAfterSeconds: RESEND_SECONDS,
        error: "server_error",
      };
    }
    const parsed = otpResponseSchema.safeParse(rpcData);
    const result = parsed.success ? parsed.data : {};
    if (result.error === "rate_limited") {
      return {
        ok: false,
        phone,
        devMode: false,
        devCode: null,
        retryAfterSeconds: result.retry_after ?? RESEND_SECONDS,
        error: "rate_limited",
      };
    }
    if (result.ok !== true || result.code === undefined) {
      return {
        ok: false,
        phone,
        devMode: false,
        devCode: null,
        retryAfterSeconds: RESEND_SECONDS,
        error: "server_error",
      };
    }

    const code = result.code;
    const sent = await sendSms(phone, code);
    return {
      ok: true,
      phone,
      devMode: !sent,
      devCode: sent ? null : code,
      retryAfterSeconds: RESEND_SECONDS,
      error: null,
    };
  });

export const verifyPhoneOtp = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input: { phone: string; code: string }) => verifySchema.parse(input))
  .handler(async ({ context, data }): Promise<VerifyOtpResult> => {
    const phone = normalizeAlgerianMobile(data.phone);
    if (phone === null) {
      return { ok: false, error: "invalid_phone" };
    }

    // The code check and the profile update happen inside the database function.
    const { data: status, error } = await context.supabase.rpc("verify_phone_otp", {
      _phone: phone,
      _code: data.code,
    });
    if (error !== null) {
      return { ok: false, error: "server_error" };
    }
    if (status === "ok") {
      return { ok: true, error: null };
    }
    if (status === "invalid_code") {
      return { ok: false, error: "invalid_code" };
    }
    if (status === "too_many_attempts") {
      return { ok: false, error: "too_many_attempts" };
    }
    if (status === "expired") {
      return { ok: false, error: "expired" };
    }
    return { ok: false, error: "server_error" };
  });
