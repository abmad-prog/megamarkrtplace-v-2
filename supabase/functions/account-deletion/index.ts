// MEGA Marketplace — account deletion API.
// Runs on Supabase Edge Functions (Deno). Only acts on the caller's own
// account: the JWT is forwarded, so auth.uid() inside the RPC is the user.
//
// POST /functions/v1/account-deletion
//   { "action": "request", "reason": "optional text" }
//   { "action": "cancel" }
//   { "action": "status" }
//
// Deploy: supabase functions deploy account-deletion
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@4.6.7";
import type { Database, Json } from "../../../src/integrations/supabase/types.ts";

const payloadSchema = z.object({
  action: z.string().optional(),
  reason: z.string().optional(),
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: Json, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {return new Response("ok", { headers: cors });}
  if (req.method !== "POST") {return json({ error: "METHOD_NOT_ALLOWED" }, 405);}

  const authHeader = req.headers.get("Authorization");
  if (authHeader === null) {return json({ error: "AUTH_REQUIRED" }, 401);}

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (url === undefined || anonKey === undefined) {
    return json({ error: "SERVER_MISCONFIGURED" }, 500);
  }

  const supabase = createClient<Database>(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError !== null || userData.user === null) {
    return json({ error: "AUTH_REQUIRED" }, 401);
  }

  let body: Json;
  try {
    const raw: unknown = await req.json();
    const parsed = payloadSchema.safeParse(raw);
    if (!parsed.success) {
      return json({ error: "INVALID_JSON" }, 400);
    }
    const payload = parsed.data;
    if (payload.action === "request") {
      const reason = payload.reason?.trim() ?? "";
      if (reason.length > 500) {return json({ error: "REASON_TOO_LONG" }, 400);}
      const { data, error } = await supabase.rpc("request_account_deletion", {
        p_reason: reason.length > 0 ? reason : null,
      });
      if (error !== null) {return json({ error: error.message }, 400);}
      body = { ok: true, request: data };
    } else if (payload.action === "cancel") {
      const { data, error } = await supabase.rpc("cancel_account_deletion");
      if (error !== null) {return json({ error: error.message }, 400);}
      body = { ok: true, request: data };
    } else if (payload.action === "status") {
      const { data, error } = await supabase
        .from("account_deletion_requests")
        .select("*")
        .order("requested_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error !== null) {return json({ error: error.message }, 400);}
      body = { ok: true, request: data };
    } else {
      return json({ error: "UNKNOWN_ACTION" }, 400);
    }
  } catch {
    return json({ error: "INVALID_JSON" }, 400);
  }

  return json(body);
});
