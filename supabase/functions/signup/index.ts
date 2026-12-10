// Account creation endpoint.
// Creates an already-confirmed Supabase auth user with the service role so
// sign-up never depends on confirmation email delivery, then the client signs
// in with the password it just supplied.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SELF_SIGNUP_ROLES = [
  "farmer",
  "buyer",
  "lender",
  "investor",
  "government",
  "input_supplier",
  "transport",
  "storage",
];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function text(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function intOrUndefined(value: unknown): number | undefined {
  const raw = typeof value === "number" ? value : parseFloat(String(value ?? ""));
  return Number.isFinite(raw) ? raw : undefined;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const email = String(payload?.email ?? "").trim().toLowerCase();
  const password = String(payload?.password ?? "");
  const raw = (payload?.metadata ?? {}) as Record<string, unknown>;

  if (!email || !email.includes("@")) {
    return json({ error: "Enter a valid email address." }, 400);
  }
  if (password.length < 8) {
    return json({ error: "Passwords need at least 8 characters." }, 400);
  }

  const requestedRole = String(raw.role ?? "").trim().toLowerCase();
  const role = SELF_SIGNUP_ROLES.includes(requestedRole) ? requestedRole : "farmer";

  const crops = Array.isArray(raw.crops)
    ? (raw.crops as unknown[]).filter((c): c is string => typeof c === "string" && c.length > 0)
    : undefined;

  const user_metadata: Record<string, unknown> = {
    role,
    name: text(raw.name),
    phone: text(raw.phone),
    state: text(raw.state),
    lga: text(raw.lga),
    organization: text(raw.organization),
    farmSize: intOrUndefined(raw.farmSize),
    experience: intOrUndefined(raw.experience),
    crops,
  };

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !serviceKey) {
    return json({ error: "Account service is not configured." }, 500);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata,
  });

  if (error) {
    const message = (error.message || "").toLowerCase();
    if (
      message.includes("already") ||
      message.includes("registered") ||
      message.includes("exists") ||
      message.includes("duplicate")
    ) {
      return json({ error: "An account already uses that email address." }, 409);
    }
    if (message.includes("password")) {
      return json({ error: "That password does not meet the security requirements." }, 400);
    }
    return json({ error: error.message || "Unable to create the account." }, 400);
  }

  return json({ ok: true, id: data.user?.id ?? null }, 200);
});