// Agromoni AI — edge function for the "Smart Farming Assistant".
// Reads OPENAI_API_KEY from the environment. If it is NOT set, the function
// returns { configured: false } and the client falls back to an honest
// offline knowledge-base lookup. It NEVER fabricates a live AI answer.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SYSTEM_PROMPT = `You are Agromoni AI, a practical farming assistant for smallholder and
commercial farmers in Nigeria. Give clear, plain-language guidance on crop
management, spacing, fertiliser, irrigation, pest and disease control, harvest
and post-harvest handling. Prefer locally relevant, low-cost, safe options.
When asked about a serious disease diagnosis, chemical dosing or a regulated
input, say that this is general guidance only and refer the farmer to a
certified extension officer or agro-dealer for a confirmed recommendation.
Keep answers short and actionable. Do not invent prices or regulations.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Content-Type": "application/json",
  };

  let messages: { role: string; content: string }[] = [];
  try {
    const body = await req.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400, headers: cors });
  }

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUser || !String(lastUser.content).trim()) {
    return new Response(JSON.stringify({ error: "No user message provided" }), { status: 400, headers: cors });
  }

  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) {
    // Live AI is not configured. The client shows an honest state and offers
    // a clearly-labelled offline knowledge lookup instead.
    return new Response(JSON.stringify({ configured: false }), { status: 200, headers: cors });
  }

  try {
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.4,
        max_tokens: 500,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages.slice(-12)],
      }),
    });

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      return new Response(
        JSON.stringify({ configured: true, error: `Upstream model error (${upstream.status}). ${detail.slice(0, 200)}` }),
        { status: 502, headers: cors },
      );
    }

    const data = await upstream.json();
    const reply = data?.choices?.[0]?.message?.content ?? "";
    return new Response(JSON.stringify({ configured: true, reply }), { status: 200, headers: cors });
  } catch (err) {
    return new Response(
      JSON.stringify({ configured: true, error: err instanceof Error ? err.message : "Edge function failed" }),
      { status: 500, headers: cors },
    );
  }
});
